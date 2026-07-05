use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Command;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentProfile {
    pub ai_peer: String,
    pub scoped_api_key: String,
    pub scoped_api_key_ref: Option<String>,
    pub label: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OnePasswordAuth {
    pub mode: String,
    pub account_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionConfig {
    pub mode: String,
    pub base_url: String,
    pub workspace_id: String,
    pub peer_name: String,
    pub admin_api_key: Option<String>,
    pub admin_api_key_ref: Option<String>,
    pub one_password_account: Option<String>,
    pub one_password_auth_mode: Option<String>,
    pub agents: Vec<AgentProfile>,
    pub active_agent_id: String,
}

const STORE_PATH: &str = "hermes-connection.json";
const STORE_KEY: &str = "connection";

fn active_agent<'a>(config: &'a ConnectionConfig) -> Result<&'a AgentProfile, String> {
    config
        .agents
        .iter()
        .find(|a| a.ai_peer == config.active_agent_id)
        .or_else(|| config.agents.first())
        .ok_or_else(|| "No agents configured".to_string())
}

#[tauri::command]
async fn load_connection(app: AppHandle) -> Result<Option<serde_json::Value>, String> {
    let store = tauri_plugin_store::StoreExt::store(&app, STORE_PATH).map_err(|e| e.to_string())?;
    let value = store.get(STORE_KEY);
    Ok(value)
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

#[tauri::command]
async fn check_peer_health(
    base_url: String,
    api_key: String,
    workspace_id: String,
    peer_id: String,
) -> Result<bool, String> {
    let url = format!(
        "{}/v3/workspaces/{}/peers",
        base_url.trim_end_matches('/'),
        workspace_id
    );
    let client = reqwest::Client::new();
    let mut request = client
        .post(url)
        .json(&serde_json::json!({ "name": peer_id }));
    if !api_key.trim().is_empty() {
        request = request.header("Authorization", format!("Bearer {}", api_key));
    }
    let response = request.send().await.map_err(|e| e.to_string())?;
    Ok(response.status().is_success())
}

fn resolve_op_script_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../scripts/resolve-op-secret.mjs")
}

#[tauri::command]
async fn resolve_onepassword_secret(
    reference: String,
    auth: OnePasswordAuth,
) -> Result<String, String> {
    let script = resolve_op_script_path();
    if !script.exists() {
        return Err(format!("1Password script not found: {}", script.display()));
    }

    let mut cmd = Command::new("node");
    cmd.arg(&script).arg(&reference).arg(&auth.mode);
    if let Some(account) = &auth.account_name {
        cmd.arg(account);
    }

    let output = cmd.output().map_err(|e| e.to_string())?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(if stderr.trim().is_empty() {
            "1Password secret resolution failed".to_string()
        } else {
            stderr.trim().to_string()
        });
    }

    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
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
            check_health,
            check_peer_health,
            resolve_onepassword_secret
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
