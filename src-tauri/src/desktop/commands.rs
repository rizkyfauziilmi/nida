//! Launch-at-login commands.
//!
//! The operating system is the source of truth: the toggle asks the plugin
//! every time instead of keeping a duplicate copy in `AppSettings`.

use serde_json::json;
use tauri::{AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;

use super::error::DesktopError;

#[tauri::command]
pub fn get_launch_at_login(app: AppHandle) -> Result<bool, DesktopError> {
    let result = app
        .autolaunch()
        .is_enabled()
        .map_err(|error| DesktopError::autostart(error.to_string()));
    match &result {
        Ok(enabled) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Debug,
            crate::logs::LogSource::Desktop,
            "Launch at login status read",
            Some(json!({ "enabled": enabled })),
        ),
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Desktop,
            "Launch at login status unavailable",
            Some(json!({ "error": error.message })),
        ),
    }
    result
}

/// Enable or disable autostart and return the state the OS actually reports.
#[tauri::command]
pub fn set_launch_at_login(app: AppHandle, enabled: bool) -> Result<bool, DesktopError> {
    let autolaunch = app.autolaunch();

    let result = (if enabled {
        autolaunch.enable()
    } else {
        autolaunch.disable()
    })
    .map_err(|error| DesktopError::autostart(error.to_string()))
    .and_then(|()| {
        autolaunch
            .is_enabled()
            .map_err(|error| DesktopError::autostart(error.to_string()))
    });

    match &result {
        Ok(enabled) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Desktop,
            "Launch at login updated",
            Some(json!({ "enabled": enabled })),
        ),
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Desktop,
            "Launch at login could not be updated",
            Some(json!({ "error": error.message })),
        ),
    }
    result
}

/// Play the bundled Adhan sample at the volume currently shown in Settings.
#[tauri::command]
pub async fn preview_adhan(app: AppHandle, volume: u8) -> Result<(), DesktopError> {
    if volume > 100 {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Audio,
            "Adhan preview rejected",
            Some(json!({ "volume": volume })),
        );
        return Err(DesktopError::invalid_audio_volume());
    }

    let player = app.state::<super::DesktopState>().audio.clone();
    let played = tauri::async_runtime::spawn_blocking(move || player.play(None, volume))
        .await
        .map_err(|error| DesktopError::audio(error.to_string()))?
        .map_err(DesktopError::audio);

    match &played {
        Ok(()) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan preview started",
            Some(json!({ "volume": volume })),
        ),
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Audio,
            "Adhan preview failed",
            Some(json!({ "volume": volume, "error": error.message })),
        ),
    }
    played
}

/// Stop any scheduled Adhan or preview immediately.
#[tauri::command]
pub fn stop_adhan(app: AppHandle) {
    let player = &app.state::<super::DesktopState>().audio;
    if player.is_playing() {
        player.stop();
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan playback stopped",
            Some(json!({ "wasPlaying": true })),
        );
    }
}

/// Whether a scheduled Adhan or preview is currently playing.
#[tauri::command]
pub fn adhan_playing(app: AppHandle) -> bool {
    app.state::<super::DesktopState>().audio.is_playing()
}
