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
    let result = if super::autostart::in_flatpak() {
        super::autostart::is_enabled()
    } else {
        app.autolaunch()
            .is_enabled()
            .map_err(|error| DesktopError::autostart(error.to_string()))
    };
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
    let result = if super::autostart::in_flatpak() {
        super::autostart::set_enabled(enabled)
    } else {
        let autolaunch = app.autolaunch();

        (if enabled {
            autolaunch.enable()
        } else {
            autolaunch.disable()
        })
        .map_err(|error| DesktopError::autostart(error.to_string()))
        .and_then(|()| {
            autolaunch
                .is_enabled()
                .map_err(|error| DesktopError::autostart(error.to_string()))
        })
    };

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

/// Play the saved Adhan at the volume currently shown in Settings.
#[tauri::command]
pub async fn preview_adhan(
    app: AppHandle,
    volume: u8,
    sound: Option<String>,
    fade_in: bool,
) -> Result<(), DesktopError> {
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

    if let Some(name) = &sound
        && !crate::settings::is_valid_custom_sound(name)
    {
        return Err(DesktopError::audio("unknown Adhan sound"));
    }

    let custom = super::sound::load(&app, sound.as_deref());
    if sound.is_some() && custom.is_none() {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Warn,
            crate::logs::LogSource::Audio,
            "Custom Adhan sound unavailable",
            None,
        );
    }

    let player = app.state::<super::DesktopState>().audio.clone();
    let played =
        tauri::async_runtime::spawn_blocking(move || player.play(None, volume, custom, fade_in))
            .await
            .map_err(|error| DesktopError::audio(error.to_string()))?
            .map_err(DesktopError::audio);

    match &played {
        Ok(()) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan preview started",
            Some(json!({ "volume": volume, "custom": sound.is_some() })),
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

/// Let the user choose a recording. Nida copies and validates it, then returns
/// the stored file name, or `None` when the dialog was cancelled.
#[tauri::command]
pub async fn pick_adhan_sound(app: AppHandle) -> Result<Option<String>, DesktopError> {
    use tauri_plugin_dialog::DialogExt;

    let dialog_app = app.clone();
    let picked = tauri::async_runtime::spawn_blocking(move || {
        dialog_app
            .dialog()
            .file()
            .set_title("Choose Adhan recording")
            .add_filter("Audio", &["ogg", "oga", "mp3", "wav"])
            .blocking_pick_file()
    })
    .await
    .map_err(|error| DesktopError::audio(error.to_string()))?;

    let Some(path) = picked else {
        return Ok(None);
    };
    let path = path
        .into_path()
        .map_err(|error| DesktopError::audio(error.to_string()))?;

    let import_app = app.clone();
    let imported =
        tauri::async_runtime::spawn_blocking(move || super::sound::import(&import_app, &path))
            .await
            .map_err(|error| DesktopError::audio(error.to_string()))?;

    match &imported {
        Ok(name) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan sound imported",
            Some(json!({
                "format": name.rsplit_once('.').map(|(_, extension)| extension),
            })),
        ),
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Audio,
            "Adhan sound import failed",
            Some(json!({ "error": error })),
        ),
    }

    imported.map(Some).map_err(DesktopError::audio)
}

/// Delete the imported recording and return to the bundled Adhan.
#[tauri::command]
pub fn clear_adhan_sound(app: AppHandle) -> Result<(), DesktopError> {
    let had_custom = crate::settings::load_current(&app)
        .ok()
        .flatten()
        .is_some_and(|settings| settings.adhan.custom_sound.is_some());

    super::sound::remove_all(&app);

    if had_custom {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan sound reset to bundled",
            None,
        );
    }

    Ok(())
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
