mod positioning;

use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, PhysicalPosition,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

const OVERLAY_LOGICAL_SIZE: f64 = 400.0;
const EDGE_MARGIN_LOGICAL: f64 = 8.0;
const DEFAULT_SHORTCUT: &str = "Ctrl+Alt+Space";

const ALLOWED_POC_ACTIONS: &[&str] = &[
    "copy",
    "open-link",
    "capture",
    "new-note",
    "folder",
    "paste",
    "search",
    "undo",
];

fn show_radial_at_cursor(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("radial")
        .ok_or_else(|| "Radial window not found".to_string())?;

    let cursor = window.cursor_position().map_err(|e| e.to_string())?;
    let monitor = window
        .monitor_from_point(cursor.x, cursor.y)
        .map_err(|e| e.to_string())?
        .or_else(|| window.current_monitor().ok().flatten())
        .or_else(|| window.primary_monitor().ok().flatten());

    if let Some(mon) = monitor {
        let scale = mon.scale_factor();
        let mon_pos = mon.position();
        let mon_size = mon.size();
        let overlay_phys = (OVERLAY_LOGICAL_SIZE * scale).round() as i32;
        let margin_phys = (EDGE_MARGIN_LOGICAL * scale).round() as i32;

        let (x, y) = positioning::clamp_overlay_origin(
            cursor.x,
            cursor.y,
            overlay_phys,
            overlay_phys,
            mon_pos.x,
            mon_pos.y,
            mon_size.width as i32,
            mon_size.height as i32,
            margin_phys,
        );
        window
            .set_position(PhysicalPosition::new(x, y))
            .map_err(|e| e.to_string())?;
    }

    window.show().map_err(|e| e.to_string())?;
    window.set_focus().map_err(|e| e.to_string())?;
    Ok(())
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
fn execute_poc_action(app: AppHandle, action_id: String) -> Result<String, String> {
    if !ALLOWED_POC_ACTIONS.contains(&action_id.as_str()) {
        return Err(format!("Unsupported PoC action: {action_id}"));
    }

    if let Some(window) = app.get_webview_window("radial") {
        let _ = window.hide();
    }

    Ok(format!("PoC action acknowledged: {action_id}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let _ = toggle_radial_at_cursor(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            let shortcut: Shortcut = DEFAULT_SHORTCUT.parse()?;
            app.global_shortcut().register(shortcut)?;

            let open_item =
                MenuItemBuilder::with_id("open", "Abrir menu radial (Ctrl+Alt+Espaço)").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Sair").build(app)?;
            let tray_menu = MenuBuilder::new(app)
                .items(&[&open_item, &quit_item])
                .build()?;

            let icon = app
                .default_window_icon()
                .ok_or("Default window icon missing")?
                .clone();

            TrayIconBuilder::new()
                .icon(icon)
                .tooltip("Orbit Actions (Ctrl+Alt+Espaço)")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => {
                        let _ = show_radial_at_cursor(app);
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
                        let _ = toggle_radial_at_cursor(tray.app_handle());
                    }
                })
                .build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![hide_overlay, execute_poc_action])
        .run(tauri::generate_context!())
        .expect("error while running Orbit Actions");
}
