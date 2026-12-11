//! Thin async Tauri commands around the settings storage layer.

use serde_json::json;
use tauri::{AppHandle, Wry};

use super::error::SettingsError;
use super::model::AppSettings;
use super::storage::{self, SettingsBackend, StoreBackend};

/// Run a blocking store/filesystem operation off the main thread.
async fn run<T, F>(app: AppHandle, task: F) -> Result<T, SettingsError>
where
    T: Send + 'static,
    F: FnOnce(&dyn SettingsBackend) -> Result<T, SettingsError> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(move || {
        let backend = StoreBackend::<Wry>::new(app);

        task(&backend)
    })
    .await
    .map_err(|error| SettingsError::storage(format!("settings task failed: {error}")))?
}

/// Return the saved settings, or `null` when onboarding has not run yet.
#[tauri::command]
pub async fn get_settings(app: AppHandle) -> Result<Option<AppSettings>, SettingsError> {
    let result = run(app.clone(), |backend| storage::load_from(backend)).await;
    match &result {
        Ok(Some(settings)) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Debug,
            crate::logs::LogSource::Settings,
            "Settings loaded",
            Some(json!({ "found": true, "settings": settings })),
        ),
        Ok(None) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Settings,
            "First-run onboarding started",
            Some(json!({ "found": false })),
        ),
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Settings,
            "Settings could not be loaded",
            Some(json!({ "error": error.message })),
        ),
    }
    result
}

/// Validate and persist settings, returning the normalized value.
#[tauri::command]
pub async fn save_settings(
    app: AppHandle,
    settings: AppSettings,
) -> Result<AppSettings, SettingsError> {
    let result = run(app.clone(), move |backend| {
        storage::save_to(backend, &settings)
    })
    .await;
    match &result {
        Ok(saved) => {
            crate::desktop::apply_adhan_preferences(&app, &saved.adhan);
            crate::desktop::settings_changed(&app);
            crate::logs::record(
                &app,
                crate::logs::LogLevel::Debug,
                crate::logs::LogSource::Settings,
                "Settings saved",
                Some(json!({ "settings": saved })),
            );
        }
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Settings,
            "Settings could not be saved",
            Some(json!({ "error": error.message })),
        ),
    }
    result
}

/// Delete persisted settings and return the app to onboarding.
#[tauri::command]
pub async fn reset_settings(app: AppHandle) -> Result<(), SettingsError> {
    let result = run(app.clone(), |backend| storage::reset(backend)).await;
    match &result {
        Ok(()) => {
            crate::desktop::stop_audio(&app);
            crate::desktop::settings_changed(&app);
            crate::logs::record(
                &app,
                crate::logs::LogLevel::Info,
                crate::logs::LogSource::Settings,
                "Settings reset",
                Some(json!({ "scope": "settings" })),
            );
        }
        Err(error) => crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Settings,
            "Settings could not be reset",
            Some(json!({ "error": error.message })),
        ),
    }
    result
}
