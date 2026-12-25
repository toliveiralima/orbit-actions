mod actions;
mod autostart;
mod config;
mod mouse_hold;
mod positioning;

use serde::Serialize;
use std::sync::atomic::{AtomicBool, AtomicI32, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{
    menu::{CheckMenuItem, CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindowBuilder,
    WindowEvent, Wry,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const OVERLAY_LOGICAL_SIZE: f64 = 420.0;
const EDGE_MARGIN_LOGICAL: f64 = 8.0;
const BLUR_GRACE_MS: u64 = 400;
const DEFAULT_SHORTCUT: &str = "Ctrl+Alt+Space";

static LAST_SHOWN_MS: AtomicU64 = AtomicU64::new(0);
static OVERLAY_ORIGIN_X: AtomicI32 = AtomicI32::new(0);
static OVERLAY_ORIGIN_Y: AtomicI32 = AtomicI32::new(0);
static OVERLAY_SCALE_MILLI: AtomicU64 = AtomicU64::new(1000);
static THEME_IS_ALCHEMY: AtomicBool = AtomicBool::new(false);
static SILENT_MODE: AtomicBool = AtomicBool::new(false);
static CANCEL_ON_OUTSIDE_CLICK: AtomicBool = AtomicBool::new(true);
static EXECUTING_ACTION: AtomicBool = AtomicBool::new(false);

struct ExecutingActionGuard;

impl Drop for ExecutingActionGuard {
    fn drop(&mut self) {
        EXECUTING_ACTION.store(false, Ordering::SeqCst);
    }
}

fn acquire_action_guard() -> Option<ExecutingActionGuard> {
    if EXECUTING_ACTION.swap(true, Ordering::SeqCst) {
        None
    } else {
        Some(ExecutingActionGuard)
    }
}

struct AppRuntimeState {
    config: Mutex<config::OrbitConfig>,
    active_shortcut: Mutex<Option<String>>,
    autostart_item: Mutex<Option<CheckMenuItem<Wry>>>,
}

#[derive(Clone, Serialize)]
struct CursorPayload {
    x: f64,
    y: f64,
}

#[derive(Clone, Serialize)]
struct AppearancePayload {
    theme: String,
    silent: bool,
}

fn current_appearance_for(app: &AppHandle) -> AppearancePayload {
    let theme = app
        .try_state::<AppRuntimeState>()
        .and_then(|st| {
            st.config
                .lock()
                .ok()
                .map(|cfg| cfg.appearance.theme.clone())
        })
        .unwrap_or_else(|| {
            if THEME_IS_ALCHEMY.load(Ordering::SeqCst) {
                "alchemy".to_string()
            } else {
                "lunar".to_string()
            }
        });
    AppearancePayload {
        theme,
        silent: SILENT_MODE.load(Ordering::SeqCst),
    }
}

fn emit_appearance(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("radial") {
        let _ = window.emit("orbit://appearance", current_appearance_for(app));
    }
}

fn emit_config_updated(app: &AppHandle, cfg: &config::OrbitConfig) {
    let _ = app.emit("orbit://config-updated", cfg);
}

fn update_persisted_config<F: FnOnce(&mut config::OrbitConfig)>(app: &AppHandle, mutate: F) {
    let state = app.state::<AppRuntimeState>();
    let saved_opt = if let Ok(mut cfg) = state.config.lock() {
        mutate(&mut cfg);
        match config::save_config_to_disk(cfg.clone()) {
            Ok(saved) => {
                *cfg = saved.clone();
                Some(saved)
            }
            Err(_) => None,
        }
    } else {
        None
    };
    if let Some(saved) = saved_opt {
        emit_config_updated(app, &saved);
    }
}

fn now_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn to_overlay_payload(screen_x: f64, screen_y: f64) -> CursorPayload {
    let origin_x = OVERLAY_ORIGIN_X.load(Ordering::SeqCst);
    let origin_y = OVERLAY_ORIGIN_Y.load(Ordering::SeqCst);
    let scale = (OVERLAY_SCALE_MILLI.load(Ordering::SeqCst) as f64) / 1000.0;
    let (x, y) =
        positioning::screen_to_overlay_logical(screen_x, screen_y, origin_x, origin_y, scale);
    CursorPayload { x, y }
}

pub fn normalize_global_shortcut_str(raw: &str) -> String {
    raw.split('+')
        .map(str::trim)
        .filter(|part| !part.is_empty())
        .map(|part| match part.to_ascii_lowercase().as_str() {
            "ctrl" | "control" | "commandorcontrol" => "Control".to_string(),
            "alt" | "option" => "Alt".to_string(),
            "shift" => "Shift".to_string(),
            "win" | "meta" | "super" => "Super".to_string(),
            "space" | "espaço" | "espaco" => "Space".to_string(),
            "menu" | "contextmenu" => "ContextMenu".to_string(),
            "esc" | "escape" => "Escape".to_string(),
            _ => part.to_string(),
        })
        .collect::<Vec<_>>()
        .join("+")
}

pub fn parse_global_shortcut(raw: &str) -> Result<Shortcut, String> {
    let normalized = normalize_global_shortcut_str(raw);
    if let Ok(sc) = normalized.parse::<Shortcut>() {
        return Ok(sc);
    }

    let tokens: Vec<&str> = normalized
        .split('+')
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .collect();
    if tokens.is_empty() {
        return Err("Atalho global vazio.".to_string());
    }

    let mut mods = Modifiers::empty();
    let mut has_context_menu = false;
    for (idx, token) in tokens.iter().enumerate() {
        let is_last = idx + 1 == tokens.len();
        match token.to_ascii_lowercase().as_str() {
            "control" | "ctrl" => mods |= Modifiers::CONTROL,
            "alt" | "option" => mods |= Modifiers::ALT,
            "shift" => mods |= Modifiers::SHIFT,
            "super" | "win" | "meta" => mods |= Modifiers::SUPER,
            "contextmenu" | "menu" if is_last => {
                has_context_menu = true;
            }
            _ => break,
        }
    }

    if has_context_menu {
        return Ok(Shortcut::new(Some(mods), Code::ContextMenu));
    }

    Err(format!("Atalho global inválido ({normalized})"))
}

fn apply_shortcut_registration(
    app: &AppHandle,
    state: &AppRuntimeState,
    enabled: bool,
    shortcut_raw: &str,
) -> Result<Option<String>, String> {
    let normalized = normalize_global_shortcut_str(shortcut_raw);
    let mut active_guard = state
        .active_shortcut
        .lock()
        .map_err(|_| "Failed to lock shortcut state".to_string())?;

    if let Some(prev) = active_guard.as_deref() {
        if enabled && prev.eq_ignore_ascii_case(&normalized) {
            return Ok(Some(normalized));
        }
        if let Ok(prev_sc) = parse_global_shortcut(prev) {
            let _ = app.global_shortcut().unregister(prev_sc);
        }
        *active_guard = None;
    }

    if !enabled {
        return Ok(None);
    }

    let parsed = parse_global_shortcut(&normalized)?;

    app.global_shortcut()
        .register(parsed)
        .map_err(|e| format!("Falha ao registrar atalho ({normalized}): {e}"))?;

    *active_guard = Some(normalized.clone());
    Ok(Some(normalized))
}

fn build_tray_tooltip(cfg: &config::OrbitConfig) -> String {
    let mouse_label = match cfg.activation.mouse_button.as_str() {
        "middle-click" => "Botão do meio",
        "xbutton1" => "Botão lateral 1",
        "xbutton2" => "Botão lateral 2",
        _ => "Segurar botão direito",
    };
    let shortcut_label = if cfg.activation.global_shortcut.trim().is_empty() {
        DEFAULT_SHORTCUT
    } else {
        cfg.activation.global_shortcut.as_str()
    };

    match cfg.activation.method.as_str() {
        "mouse" => format!("Saturnus Actio — {mouse_label}"),
        "keyboard" => format!("Saturnus Actio — {shortcut_label}"),
        _ => format!("Saturnus Actio — {mouse_label} ou {shortcut_label}"),
    }
}

fn sync_runtime_from_config(
    app: &AppHandle,
    state: &AppRuntimeState,
    cfg: &config::OrbitConfig,
    sync_shortcut: bool,
) {
    THEME_IS_ALCHEMY.store(cfg.appearance.theme == "alchemy", Ordering::SeqCst);
    SILENT_MODE.store(cfg.appearance.silent, Ordering::SeqCst);
    CANCEL_ON_OUTSIDE_CLICK.store(cfg.activation.cancel_on_outside_click, Ordering::SeqCst);

    let mouse_enabled = cfg.activation.method == "mouse" || cfg.activation.method == "both";
    mouse_hold::configure_mouse_activation(
        mouse_enabled,
        &cfg.activation.mouse_button,
        cfg.activation.hold_threshold_ms,
        cfg.activation.drag_tolerance_px,
    );

    if sync_shortcut {
        let keyboard_enabled =
            cfg.activation.method == "keyboard" || cfg.activation.method == "both";
        let candidate = if cfg.activation.global_shortcut.trim().is_empty() {
            DEFAULT_SHORTCUT
        } else {
            cfg.activation.global_shortcut.as_str()
        };
        if let Err(err) = apply_shortcut_registration(app, state, keyboard_enabled, candidate) {
            eprintln!("[orbit-actions] global shortcut warning ({candidate}): {err}");
        }
    }

    if let Ok(guard) = state.autostart_item.lock() {
        if let Some(item) = guard.as_ref() {
            let _ = item.set_checked(autostart::is_enabled());
        }
    }

    if let Some(tray) = app.tray_by_id("main-tray") {
        let _ = tray.set_tooltip(Some(build_tray_tooltip(cfg)));
    }

    emit_appearance(app);
    emit_config_updated(app, cfg);
}

fn open_settings_window(app: &AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.unminimize();
        window.show().map_err(|e| e.to_string())?;
        let _ = window.set_focus();
        return Ok(());
    }

    let window = WebviewWindowBuilder::new(
        app,
        "settings",
        WebviewUrl::App("index.html?view=settings".into()),
    )
    .title("Saturnus Actio — Configurações")
    .inner_size(1120.0, 760.0)
    .min_inner_size(820.0, 600.0)
    .resizable(true)
    .decorations(true)
    .transparent(false)
    .center()
    .build()
    .map_err(|e| format!("Falha ao abrir janela de configurações: {e}"))?;

    let _ = window.set_focus();
    Ok(())
}

fn show_radial_at(app: &AppHandle, cursor_x: f64, cursor_y: f64) -> Result<(), String> {
    if mouse_hold::is_suspended() || mouse_hold::is_foreground_app_excluded() {
        return Ok(());
    }
    if let Some(proc_name) = mouse_hold::get_foreground_process_name() {
        let _ = app.emit("orbit://active-app", proc_name);
    }
    actions::capture_foreground_target();
    let window = app
        .get_webview_window("radial")
        .ok_or_else(|| "Radial window not found".to_string())?;

    let monitor = window
        .monitor_from_point(cursor_x, cursor_y)
        .map_err(|e| e.to_string())?
        .or_else(|| window.current_monitor().ok().flatten())
        .or_else(|| window.primary_monitor().ok().flatten());

    let mut placed = (cursor_x.round() as i32, cursor_y.round() as i32);
    if let Some(mon) = monitor {
        let scale = mon.scale_factor();
        let mon_pos = mon.position();
        let mon_size = mon.size();
        let overlay_phys = (OVERLAY_LOGICAL_SIZE * scale).round() as i32;
        let margin_phys = (EDGE_MARGIN_LOGICAL * scale).round() as i32;

        let (x, y) = positioning::clamp_overlay_origin(
            cursor_x,
            cursor_y,
            overlay_phys,
            overlay_phys,
            mon_pos.x,
            mon_pos.y,
            mon_size.width as i32,
            mon_size.height as i32,
            margin_phys,
        );
        placed = (x, y);
        OVERLAY_ORIGIN_X.store(x, Ordering::SeqCst);
        OVERLAY_ORIGIN_Y.store(y, Ordering::SeqCst);
        OVERLAY_SCALE_MILLI.store((scale * 1000.0).round() as u64, Ordering::SeqCst);
        window
            .set_position(PhysicalPosition::new(x, y))
            .map_err(|e| e.to_string())?;
    }

    LAST_SHOWN_MS.store(now_epoch_ms(), Ordering::SeqCst);
    mouse_hold::set_overlay_active(true);
    let _ = window.set_always_on_top(true);
    window.show().map_err(|e| e.to_string())?;
    let _ = window.set_focus();
    let _ = window.emit("orbit://appearance", current_appearance_for(app));
    let _ = window.emit("orbit://opened", ());
    eprintln!(
        "[orbit-actions] overlay shown at ({}, {}) for cursor ({}, {})",
        placed.0, placed.1, cursor_x, cursor_y
    );
    Ok(())
}

fn show_radial_at_cursor(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("radial")
        .ok_or_else(|| "Radial window not found".to_string())?;

    let (cursor_x, cursor_y) = match mouse_hold::current_cursor_pos() {
        Some(pos) => pos,
        None => window
            .cursor_position()
            .map(|p| (p.x, p.y))
            .map_err(|e| e.to_string())?,
    };

    show_radial_at(app, cursor_x, cursor_y)
}

fn toggle_radial_at_cursor(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("radial")
        .ok_or_else(|| "Radial window not found".to_string())?;

    if window.is_visible().unwrap_or(false) {
        mouse_hold::set_overlay_active(false);
        window.hide().map_err(|e| e.to_string())
    } else {
        show_radial_at_cursor(app)
    }
}

#[tauri::command]
fn hide_overlay(window: tauri::WebviewWindow) -> Result<(), String> {
    mouse_hold::set_overlay_active(false);
    window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_dial_wheel_enabled(enabled: bool) {
    mouse_hold::set_dial_wheel_enabled(enabled);
}

#[tauri::command]
fn execute_ring_action(app: AppHandle, action: actions::CustomActionRequest) -> Result<(), String> {
    actions::validate_ring_action(&action)?;

    let Some(guard) = acquire_action_guard() else {
        return Ok(());
    };

    let action_clone = action.clone();
    std::thread::spawn(move || {
        let _guard = guard;
        std::thread::sleep(std::time::Duration::from_millis(110));
        if let Some(window) = app.get_webview_window("radial") {
            mouse_hold::set_overlay_active(false);
            let _ = window.hide();
        }
        if let Err(err) = actions::perform_ring_action(&action_clone) {
            eprintln!(
                "[orbit-actions] ring action error ({} / {}): {err}",
                action_clone.id, action_clone.action_type
            );
        }
    });

    Ok(())
}

#[tauri::command]
fn load_config(state: State<'_, AppRuntimeState>) -> Result<config::OrbitConfig, String> {
    let mut cfg = state
        .config
        .lock()
        .map_err(|_| "Failed to lock configuration state".to_string())?
        .clone();
    cfg.preferences.start_with_windows = autostart::is_enabled();
    Ok(cfg)
}

#[tauri::command]
fn save_config(
    app: AppHandle,
    state: State<'_, AppRuntimeState>,
    config: config::OrbitConfig,
) -> Result<config::OrbitConfig, String> {
    let saved = config::save_config_to_disk(config)?;
    {
        let mut guard = state
            .config
            .lock()
            .map_err(|_| "Failed to lock configuration state".to_string())?;
        *guard = saved.clone();
    }
    sync_runtime_from_config(&app, &state, &saved, true);
    Ok(saved)
}

#[tauri::command]
fn reset_config(
    app: AppHandle,
    state: State<'_, AppRuntimeState>,
) -> Result<config::OrbitConfig, String> {
    let mut fresh = config::OrbitConfig::default();
    fresh.preferences.start_with_windows = autostart::is_enabled();
    let saved = config::save_config_to_disk(fresh)?;
    {
        let mut guard = state
            .config
            .lock()
            .map_err(|_| "Failed to lock configuration state".to_string())?;
        *guard = saved.clone();
    }
    sync_runtime_from_config(&app, &state, &saved, true);
    Ok(saved)
}

#[tauri::command]
fn get_autostart_enabled() -> bool {
    autostart::is_enabled()
}

#[tauri::command]
fn set_autostart_enabled(
    app: AppHandle,
    state: State<'_, AppRuntimeState>,
    enabled: bool,
) -> Result<bool, String> {
    autostart::set_enabled(enabled)?;
    let actual = autostart::is_enabled();

    if let Ok(guard) = state.autostart_item.lock() {
        if let Some(item) = guard.as_ref() {
            let _ = item.set_checked(actual);
        }
    }

    if let Ok(mut cfg_guard) = state.config.lock() {
        cfg_guard.preferences.start_with_windows = actual;
        if let Ok(saved) = config::save_config_to_disk(cfg_guard.clone()) {
            *cfg_guard = saved.clone();
            emit_config_updated(&app, &saved);
        }
    }

    Ok(actual)
}

#[tauri::command]
fn update_global_shortcut(
    app: AppHandle,
    state: State<'_, AppRuntimeState>,
    shortcut: String,
    _previous_shortcut: Option<String>,
) -> Result<String, String> {
    let keyboard_enabled = state
        .config
        .lock()
        .map(|c| c.activation.method == "keyboard" || c.activation.method == "both")
        .unwrap_or(true);

    let registered = apply_shortcut_registration(&app, &state, keyboard_enabled, &shortcut)?;
    Ok(registered.unwrap_or_else(|| normalize_global_shortcut_str(&shortcut)))
}

#[tauri::command]
fn open_settings(app: AppHandle) -> Result<(), String> {
    open_settings_window(&app)
}

#[tauri::command]
fn open_developer_link(destination: String, url: String) -> Result<(), String> {
    let allowed_url = actions::developer_link_target(&destination)?;
    if url != allowed_url {
        return Err("O endereço não corresponde ao destino oficial.".to_string());
    }
    actions::open_developer_link(&destination)
}

#[tauri::command]
fn load_workspace_state() -> Result<Option<String>, String> {
    Ok(config::load_workspace_json_from_disk())
}

#[tauri::command]
fn save_workspace_state(payload: String) -> Result<(), String> {
    config::save_workspace_json_to_disk(&payload)
}

#[tauri::command]
fn clear_workspace_state() -> Result<(), String> {
    config::clear_workspace_json_on_disk()
}

#[tauri::command]
fn set_activation_suspended(app: AppHandle, suspended: bool) -> Result<(), String> {
    mouse_hold::set_suspended(suspended);
    if let Some(tray) = app.tray_by_id("main-tray") {
        let state = app.state::<AppRuntimeState>();
        let tooltip = state
            .config
            .lock()
            .map(|cfg| {
                if suspended {
                    "Saturnus Actio — Ativação pausada".to_string()
                } else {
                    build_tray_tooltip(&cfg)
                }
            })
            .unwrap_or_else(|_| "Saturnus Actio".to_string());
        let _ = tray.set_tooltip(Some(tooltip));
    }
    Ok(())
}

#[tauri::command]
fn set_excluded_apps(apps: Vec<String>) -> Result<(), String> {
    mouse_hold::set_excluded_apps(apps);
    Ok(())
}

#[tauri::command]
fn get_foreground_process() -> Option<String> {
    mouse_hold::get_foreground_process_name()
}

#[tauri::command]
fn open_orbit_search(app: AppHandle) -> Result<(), String> {
    open_settings_window(&app)?;
    let _ = app.emit("orbit://open-search", ());
    Ok(())
}

#[tauri::command]
fn open_safe_file(path: String) -> Result<(), String> {
    actions::open_safe_file(&path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if !autostart::acquire_single_instance() {
        return;
    }

    let mut initial_config = config::load_config_from_disk();
    initial_config.preferences.start_with_windows = autostart::is_enabled();

    tauri::Builder::default()
        .manage(AppRuntimeState {
            config: Mutex::new(initial_config),
            active_shortcut: Mutex::new(None),
            autostart_item: Mutex::new(None),
        })
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Err(err) = toggle_radial_at_cursor(app) {
                            eprintln!("[orbit-actions] shortcut toggle error: {err}");
                        }
                    }
                })
                .build(),
        )
        .on_window_event(|window, event| {
            if window.label() == "radial" {
                if let WindowEvent::Focused(false) = event {
                    let elapsed =
                        now_epoch_ms().saturating_sub(LAST_SHOWN_MS.load(Ordering::SeqCst));
                    if CANCEL_ON_OUTSIDE_CLICK.load(Ordering::SeqCst)
                        && !mouse_hold::is_holding()
                        && !EXECUTING_ACTION.load(Ordering::SeqCst)
                        && elapsed >= BLUR_GRACE_MS
                    {
                        let _ = window.hide();
                        mouse_hold::set_overlay_active(false);
                    }
                }
            }
        })
        .setup(|app| {
            let state = app.state::<AppRuntimeState>();
            let initial_snapshot = state.config.lock().map(|g| g.clone()).unwrap_or_default();

            let open_item =
                MenuItemBuilder::with_id("open", "Abrir menu radial (Segurar botão direito)")
                    .build(app)?;
            let settings_item =
                MenuItemBuilder::with_id("open_settings", "Configurações...").build(app)?;
            let lunar_item =
                MenuItemBuilder::with_id("theme_lunar", "Tema: Lunar (padrão)").build(app)?;
            let alchemy_item =
                MenuItemBuilder::with_id("theme_alchemy", "Tema: Alchemy").build(app)?;
            let silent_item =
                MenuItemBuilder::with_id("toggle_silent", "Alternar modo Silent").build(app)?;
            let autostart_item =
                CheckMenuItemBuilder::with_id("toggle_autostart", "Iniciar com o Windows")
                    .checked(autostart::is_enabled())
                    .build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Sair").build(app)?;
            let tray_menu = MenuBuilder::new(app)
                .items(&[
                    &open_item,
                    &settings_item,
                    &lunar_item,
                    &alchemy_item,
                    &silent_item,
                    &autostart_item,
                    &quit_item,
                ])
                .build()?;

            if let Ok(mut guard) = state.autostart_item.lock() {
                *guard = Some(autostart_item.clone());
            }

            sync_runtime_from_config(app.handle(), &state, &initial_snapshot, true);

            let icon = app
                .default_window_icon()
                .ok_or("Default window icon missing")?
                .clone();

            let autostart_item_handle = autostart_item.clone();
            TrayIconBuilder::with_id("main-tray")
                .icon(icon)
                .tooltip(build_tray_tooltip(&initial_snapshot))
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id().as_ref() {
                    "open" => {
                        if let Err(err) = show_radial_at_cursor(app) {
                            eprintln!("[orbit-actions] tray open error: {err}");
                        }
                    }
                    "open_settings" => {
                        if let Err(err) = open_settings_window(app) {
                            eprintln!("[orbit-actions] settings open error: {err}");
                        }
                    }
                    "theme_lunar" => {
                        THEME_IS_ALCHEMY.store(false, Ordering::SeqCst);
                        update_persisted_config(app, |cfg| {
                            cfg.appearance.theme = "lunar".to_string();
                        });
                        emit_appearance(app);
                    }
                    "theme_alchemy" => {
                        THEME_IS_ALCHEMY.store(true, Ordering::SeqCst);
                        update_persisted_config(app, |cfg| {
                            cfg.appearance.theme = "alchemy".to_string();
                        });
                        emit_appearance(app);
                    }
                    "toggle_silent" => {
                        let next = !SILENT_MODE.load(Ordering::SeqCst);
                        SILENT_MODE.store(next, Ordering::SeqCst);
                        update_persisted_config(app, |cfg| {
                            cfg.appearance.silent = next;
                        });
                        emit_appearance(app);
                    }
                    "toggle_autostart" => {
                        let next = !autostart::is_enabled();
                        if let Err(err) = autostart::set_enabled(next) {
                            eprintln!("[orbit-actions] autostart toggle error: {err}");
                        } else {
                            let actual = autostart::is_enabled();
                            let _ = autostart_item_handle.set_checked(actual);
                            update_persisted_config(app, |cfg| {
                                cfg.preferences.start_with_windows = actual;
                            });
                        }
                    }
                    "quit" => {
                        mouse_hold::stop_right_hold_listener();
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Err(err) = toggle_radial_at_cursor(tray.app_handle()) {
                            eprintln!("[orbit-actions] tray toggle error: {err}");
                        }
                    }
                })
                .build(app)?;
            eprintln!("[orbit-actions] tray icon ready");

            let open_app = app.handle().clone();
            let move_app = app.handle().clone();
            let release_app = app.handle().clone();
            let wheel_app = app.handle().clone();
            mouse_hold::set_dial_wheel_callback(move |delta| {
                let handle = wheel_app.clone();
                let _ = wheel_app.run_on_main_thread(move || {
                    if let Some(window) = handle.get_webview_window("radial") {
                        let _ = window
                            .emit("orbit://dial-wheel", serde_json::json!({ "delta": delta }));
                    }
                });
            });
            mouse_hold::start_right_hold_listener(
                move |x, y| {
                    let handle = open_app.clone();
                    let _ = open_app.run_on_main_thread(move || {
                        if let Err(err) = show_radial_at(&handle, x, y) {
                            eprintln!("[orbit-actions] show_radial_at error: {err}");
                        }
                    });
                },
                move |x, y| {
                    let handle = move_app.clone();
                    let _ = move_app.run_on_main_thread(move || {
                        if let Some(window) = handle.get_webview_window("radial") {
                            let _ = window.emit("orbit://cursor-move", to_overlay_payload(x, y));
                        }
                    });
                },
                move |x, y| {
                    let handle = release_app.clone();
                    let _ = release_app.run_on_main_thread(move || {
                        if let Some(window) = handle.get_webview_window("radial") {
                            let _ = window.emit("orbit://hold-released", to_overlay_payload(x, y));
                        }
                    });
                },
            );
            eprintln!("[orbit-actions] mouse activation listener active");

            if !autostart::is_autostart_launch(std::env::args()) {
                let startup_app = app.handle().clone();
                let _ = app.handle().run_on_main_thread(move || {
                    let _ = show_radial_at_cursor(&startup_app);
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            hide_overlay,
            execute_ring_action,
            load_config,
            save_config,
            reset_config,
            get_autostart_enabled,
            set_autostart_enabled,
            update_global_shortcut,
            open_settings,
            open_developer_link,
            load_workspace_state,
            save_workspace_state,
            clear_workspace_state,
            set_activation_suspended,
            set_excluded_apps,
            set_dial_wheel_enabled,
            get_foreground_process,
            open_orbit_search,
            open_safe_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running Saturnus Actio");
}

#[cfg(test)]
mod tests {
    use super::{acquire_action_guard, normalize_global_shortcut_str, parse_global_shortcut};

    #[test]
    fn action_guard_prevents_reentry_and_releases_on_panic() {
        {
            let guard = acquire_action_guard().expect("first acquisition succeeds");
            assert!(acquire_action_guard().is_none());
            drop(guard);
        }

        let panicked = std::panic::catch_unwind(|| {
            let _guard = acquire_action_guard().expect("re-acquisition succeeds");
            panic!("simulated action panic");
        });
        assert!(panicked.is_err());

        assert!(acquire_action_guard().is_some());
    }

    #[test]
    fn normalizes_and_parses_global_shortcuts() {
        let s1 = normalize_global_shortcut_str("Ctrl+Alt+Space");
        assert_eq!(s1, "Control+Alt+Space");
        assert!(parse_global_shortcut(&s1).is_ok());

        let s2 = normalize_global_shortcut_str("Control+ContextMenu");
        assert_eq!(s2, "Control+ContextMenu");
        assert!(parse_global_shortcut(&s2).is_ok());

        let s3 = normalize_global_shortcut_str("Alt+Espaço");
        assert_eq!(s3, "Alt+Space");
        assert!(parse_global_shortcut(&s3).is_ok());
    }
}
