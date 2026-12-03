//! Mosaiq Studio: the Tauri commands the interface calls, and start-up.

mod carddav;
mod codec;
mod dns;
mod export;
mod import;
mod model;
mod outlook;
mod procs;
mod store;
mod thunderbird;

use model::Library;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{Manager, State};

struct App {
    /// The library as last saved: exports, syncs and the CardDAV server read from here.
    library: Arc<Mutex<Library>>,
    carddav: carddav::Carddav,
    /// One sync per mail app at a time.
    outlook: Mutex<()>,
    thunderbird: Mutex<()>,
}

fn data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map_err(|e| format!("The data folder couldn't be found: {e}"))
}

fn lists(state: &App, ids: Option<&[String]>) -> Vec<model::Resolved> {
    state.library.lock().map(|l| l.resolve(ids)).unwrap_or_default()
}

#[tauri::command]
fn load_library(app: tauri::AppHandle, state: State<App>) -> Result<store::Loaded, String> {
    let loaded = store::load(&data_dir(&app)?);
    if let Ok(mut l) = state.library.lock() {
        *l = loaded.library.clone();
    }
    Ok(loaded)
}

#[tauri::command]
fn save_library(app: tauri::AppHandle, state: State<App>, library: Library) -> Result<(), String> {
    store::save(&data_dir(&app)?, &library)?;
    if let Ok(mut l) = state.library.lock() {
        *l = library;
    }
    Ok(())
}

#[tauri::command]
fn data_folder(app: tauri::AppHandle) -> Result<String, String> {
    let dir = data_dir(&app)?;
    let _ = std::fs::create_dir_all(&dir);
    Ok(dir.display().to_string())
}

#[tauri::command]
async fn read_import(path: String) -> Result<import::ImportFile, String> {
    tauri::async_runtime::spawn_blocking(move || import::read(std::path::Path::new(&path))).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn export_lists(state: State<'_, App>, path: String, format: String, ids: Option<Vec<String>>) -> Result<(), String> {
    let lists = lists(&state, ids.as_deref());
    tauri::async_runtime::spawn_blocking(move || export::export(std::path::Path::new(&path), &format, &lists)).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn thunderbird_status() -> Result<thunderbird::Status, String> {
    tauri::async_runtime::spawn_blocking(thunderbird::status).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn thunderbird_sync(app: tauri::AppHandle, profiles: Vec<String>) -> Result<thunderbird::Report, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<App>();
        let _one = state.thunderbird.lock().map_err(|e| e.to_string())?;
        thunderbird::sync(&profiles, &lists(&state, None))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn thunderbird_disconnect(profile: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || thunderbird::disconnect(&profile)).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn outlook_status() -> Result<outlook::Status, String> {
    tauri::async_runtime::spawn_blocking(outlook::status).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn outlook_sync(app: tauri::AppHandle, options: outlook::Options) -> Result<outlook::Report, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<App>();
        let _one = state.outlook.lock().map_err(|e| e.to_string())?;
        outlook::sync(&lists(&state, None), &options)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn outlook_remove(app: tauri::AppHandle, options: outlook::Options) -> Result<outlook::Report, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<App>();
        let _one = state.outlook.lock().map_err(|e| e.to_string())?;
        outlook::remove(&options)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn outlook_groups(app: tauri::AppHandle) -> Result<Vec<model::SourceGroup>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<App>();
        let _one = state.outlook.lock().map_err(|e| e.to_string())?;
        outlook::read_groups()
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn outlook_stores(app: tauri::AppHandle) -> Result<Vec<outlook::Store>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<App>();
        let _one = state.outlook.lock().map_err(|e| e.to_string())?;
        outlook::stores()
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn thunderbird_groups() -> Result<Vec<model::SourceGroup>, String> {
    tauri::async_runtime::spawn_blocking(thunderbird::groups).await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn carddav_status(state: State<App>) -> carddav::Status {
    state.carddav.status()
}

#[tauri::command]
async fn carddav_configure(app: tauri::AppHandle, enabled: bool, port: u16, per_list: bool) -> Result<carddav::Status, String> {
    tauri::async_runtime::spawn_blocking(move || app.state::<App>().carddav.configure(enabled, port, per_list)).await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn carddav_new_password(state: State<App>) -> Result<carddav::Status, String> {
    state.carddav.renew_password()
}

/// Whether each domain can receive mail (MX lookup through Windows' name server).
#[tauri::command]
async fn check_domains(domains: Vec<String>) -> Result<Vec<dns::DomainCheck>, String> {
    tauri::async_runtime::spawn_blocking(move || dns::check(&domains)).await.map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            // The library is read here too, so the CardDAV server can answer before the window has loaded.
            let dir = data_dir(app.handle())?;
            let library = Arc::new(Mutex::new(store::load(&dir).library));
            let carddav = carddav::Carddav::new(dir, library.clone());
            carddav.start_if_enabled();
            app.manage(App { library, carddav, outlook: Mutex::new(()), thunderbird: Mutex::new(()) });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_library,
            save_library,
            data_folder,
            read_import,
            export_lists,
            thunderbird_status,
            thunderbird_sync,
            thunderbird_disconnect,
            outlook_status,
            outlook_sync,
            outlook_remove,
            outlook_groups,
            outlook_stores,
            thunderbird_groups,
            carddav_status,
            carddav_configure,
            carddav_new_password,
            check_domains,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Mosaiq Studio");
}
