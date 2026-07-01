use serde::{Deserialize, Serialize};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionConfig {
    pub mode: String,
    pub base_url: String,
    pub api_key: String,
    pub workspace_id: String,
    pub peer_name: String,
    pub ai_peer: String,
}

const STORE_PATH: &str = "hermes-connection.json";
const STORE_KEY: &str = "connection";

#[tauri::command]
async fn load_connection(app: AppHandle) -> Result<Option<ConnectionConfig>, String> {
    let store = tauri_plugin_store::StoreExt::store(&app, STORE_PATH).map_err(|e| e.to_string())?;
    let value = store.get(STORE_KEY);
    match value {
        Some(v) => serde_json::from_value(v).map_err(|e| e.to_string()),
        None => Ok(None),
    }
}

#[tauri::command]
async fn save_connection(app: AppHandle, config: ConnectionConfig) -> Result<(), String> {
    let store = tauri_plugin_store::StoreExt::store(&app, STORE_PATH).map_err(|e| e.to_string())?;
    store.set(
        STORE_KEY,
        serde_json::to_value(&config).map_err(|e| e.to_string())?,
    );
    store.save().map_err(|e| e.to_string())
}

#[tauri::command]
async fn clear_connection(app: AppHandle) -> Result<(), String> {
    let store = tauri_plugin_store::StoreExt::store(&app, STORE_PATH).map_err(|e| e.to_string())?;
    store.delete(STORE_KEY);
    store.save().map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_health(base_url: String, api_key: String) -> Result<bool, String> {
    let url = format!("{}/v3/workspaces?size=1", base_url.trim_end_matches('/'));
    let client = reqwest::Client::new();
    let mut request = client.get(url);
    if !api_key.trim().is_empty() {
        request = request.header("Authorization", format!("Bearer {}", api_key));
    }
    let response = request.send().await.map_err(|e| e.to_string())?;
    Ok(response.status().is_success())
}

fn build_menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let show = MenuItem::with_id(app, "show", "Show Hermes", true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let quit = PredefinedMenuItem::quit(app, Some("Quit"))?;
    let file = Submenu::with_items(app, "File", true, &[&show, &settings, &quit])?;
    let edit = Submenu::with_items(
        app,
        "Edit",
        true,
        &[
            &PredefinedMenuItem::undo(app, None)?,
            &PredefinedMenuItem::redo(app, None)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, None)?,
            &PredefinedMenuItem::copy(app, None)?,
            &PredefinedMenuItem::paste(app, None)?,
        ],
    )?;
    Menu::with_items(app, &[&file, &edit])
}

fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let menu = build_menu(app)?;
    let _tray = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Hermes Desktop")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "settings" => {
                let _ = app.emit("navigate", "/settings");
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
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .setup(|app| {
            setup_tray(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_connection,
            save_connection,
            clear_connection,
            check_health
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
