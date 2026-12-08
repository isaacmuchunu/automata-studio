#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use automata_core::{dispatch,Request};
use serde_json::Value;

// Only validated pure computational operations are exposed. No filesystem,
// shell, network, arbitrary command execution or privileged plugin APIs.
#[tauri::command]
async fn native_compute(request: Request) -> Result<Value,String> {
    tauri::async_runtime::spawn_blocking(move || dispatch(request))
        .await.map_err(|e|e.to_string())?
}
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![native_compute])
        .run(tauri::generate_context!())
        .expect("desktop runtime initialization failed");
}
