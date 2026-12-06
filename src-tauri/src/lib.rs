mod actions;
mod autostart;
mod mouse_hold;
mod positioning;

use serde::Serialize;
use std::sync::atomic::{AtomicBool, AtomicI32, AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{
    menu::{CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, WindowEvent,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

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
static EXECUTING_ACTION: AtomicBool = AtomicBool::new(false);

const ALLOWED_ACTIONS: &[&str] = &[
    "copy",
    "search",
    "capture",
    "new-note",
    "paste",
    "folder",
    "undo",
    "open-link",
];

#[derive(Clone, Serialize)]
struct CursorPayload {
    x: f64,
    y: f64,
}

#[derive(Clone, Serialize)]
struct AppearancePayload {
    theme: &'static str,
    silent: bool,
}

fn current_appearance() -> AppearancePayload {
    AppearancePayload {
        theme: if THEME_IS_ALCHEMY.load(Ordering::SeqCst) {
            "alchemy"
        } else {
            "lunar"
        },
        silent: SILENT_MODE.load(Ordering::SeqCst),
    }
}

fn emit_appearance(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("radial") {
        let _ = window.emit("orbit://appearance", current_appearance());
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

fn show_radial_at(app: &AppHandle, cursor_x: f64, cursor_y: f64) -> Result<(), String> {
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
    let _ = window.set_always_on_top(true);
    window.show().map_err(|e| e.to_string())?;
    let _ = window.set_focus();
    let _ = window.emit("orbit://appearance", current_appearance());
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
        window.hide().map_err(|e| e.to_string())
    } else {
        show_radial_at_cursor(app)
    }
}

#[tauri::command]
fn hide_overlay(window: tauri::WebviewWindow) -> Result<(), String> {
    window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
fn execute_action(app: AppHandle, action_id: String) -> Result<(), String> {
    if !ALLOWED_ACTIONS.contains(&action_id.as_str()) {
        return Err(format!("Unsupported action: {action_id}"));
    }

    if EXECUTING_ACTION.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(110));
        if let Some(window) = app.get_webview_window("radial") {
            let _ = window.hide();
        }
        if let Err(err) = actions::perform_action(&action_id) {
            eprintln!("[orbit-actions] action error ({action_id}): {err}");
        }
        EXECUTING_ACTION.store(false, Ordering::SeqCst);
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if !autostart::acquire_single_instance() {
        return;
    }

    tauri::Builder::default()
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
                    if !mouse_hold::is_holding()
                        && !EXECUTING_ACTION.load(Ordering::SeqCst)
                        && elapsed >= BLUR_GRACE_MS
                    {
                        let _ = window.hide();
                    }
                }
            }
        })
        .setup(|app| {
            match DEFAULT_SHORTCUT.parse::<Shortcut>() {
                Ok(shortcut) => {
                    if let Err(err) = app.global_shortcut().register(shortcut) {
                        eprintln!(
                            "[orbit-actions] global shortcut warning ({DEFAULT_SHORTCUT}): {err}"
                        );
                    }
                }
                Err(err) => {
                    eprintln!("[orbit-actions] invalid default shortcut: {err}");
                }
            }

            let open_item =
                MenuItemBuilder::with_id("open", "Abrir menu radial (Segurar botão direito)")
                    .build(app)?;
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
                    &lunar_item,
                    &alchemy_item,
                    &silent_item,
                    &autostart_item,
                    &quit_item,
                ])
                .build()?;

            let icon = app
                .default_window_icon()
                .ok_or("Default window icon missing")?
                .clone();

            let autostart_item_handle = autostart_item.clone();
            TrayIconBuilder::new()
                .icon(icon)
                .tooltip("Orbit Actions — Segure botão direito ou Ctrl+Alt+Espaço")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id().as_ref() {
                    "open" => {
                        if let Err(err) = show_radial_at_cursor(app) {
                            eprintln!("[orbit-actions] tray open error: {err}");
                        }
                    }
                    "theme_lunar" => {
                        THEME_IS_ALCHEMY.store(false, Ordering::SeqCst);
                        emit_appearance(app);
                    }
                    "theme_alchemy" => {
                        THEME_IS_ALCHEMY.store(true, Ordering::SeqCst);
                        emit_appearance(app);
                    }
                    "toggle_silent" => {
                        let next = !SILENT_MODE.load(Ordering::SeqCst);
                        SILENT_MODE.store(next, Ordering::SeqCst);
                        emit_appearance(app);
                    }
                    "toggle_autostart" => {
                        let next = !autostart::is_enabled();
                        if let Err(err) = autostart::set_enabled(next) {
                            eprintln!("[orbit-actions] autostart toggle error: {err}");
                        } else {
                            let _ = autostart_item_handle.set_checked(next);
                        }
                    }
                    "quit" => {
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
            eprintln!("[orbit-actions] right-button hold listener active (240ms)");

            if !autostart::is_autostart_launch(std::env::args()) {
                let startup_app = app.handle().clone();
                let _ = app.handle().run_on_main_thread(move || {
                    let _ = show_radial_at_cursor(&startup_app);
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![hide_overlay, execute_action])
        .run(tauri::generate_context!())
        .expect("error while running Orbit Actions");
}
