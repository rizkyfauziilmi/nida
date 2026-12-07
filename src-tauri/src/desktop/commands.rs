//! Launch-at-login commands.
//!
//! The operating system is the source of truth: the toggle asks the plugin
//! every time instead of keeping a duplicate copy in `AppSettings`.

use tauri::{AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;

use super::error::DesktopError;

#[tauri::command]
pub fn get_launch_at_login(app: AppHandle) -> Result<bool, DesktopError> {
    app.autolaunch()
        .is_enabled()
        .map_err(|error| DesktopError::autostart(error.to_string()))
}

/// Enable or disable autostart and return the state the OS actually reports.
#[tauri::command]
pub fn set_launch_at_login(app: AppHandle, enabled: bool) -> Result<bool, DesktopError> {
    let autolaunch = app.autolaunch();

    if enabled {
        autolaunch.enable()
    } else {
        autolaunch.disable()
    }
    .map_err(|error| DesktopError::autostart(error.to_string()))?;

    autolaunch
        .is_enabled()
        .map_err(|error| DesktopError::autostart(error.to_string()))
}

/// Play the bundled Adhan sample at the volume currently shown in Settings.
#[tauri::command]
pub async fn preview_adhan(app: AppHandle, volume: u8) -> Result<(), DesktopError> {
    if volume > 100 {
        return Err(DesktopError::invalid_audio_volume());
    }

    let player = app.state::<super::DesktopState>().audio.clone();
    tauri::async_runtime::spawn_blocking(move || player.play(None, volume))
        .await
        .map_err(|error| DesktopError::audio(error.to_string()))?
        .map_err(DesktopError::audio)
}

/// Stop any scheduled Adhan or preview immediately.
#[tauri::command]
pub fn stop_adhan(app: AppHandle) {
    app.state::<super::DesktopState>().audio.stop();
}

/// Whether a scheduled Adhan or preview is currently playing.
#[tauri::command]
pub fn adhan_playing(app: AppHandle) -> bool {
    app.state::<super::DesktopState>().audio.is_playing()
}
