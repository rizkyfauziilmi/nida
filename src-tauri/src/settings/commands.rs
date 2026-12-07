//! Thin async Tauri commands around the settings storage layer.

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
    run(app, |backend| storage::load_from(backend)).await
}

/// Validate and persist settings, returning the normalized value.
#[tauri::command]
pub async fn save_settings(
    app: AppHandle,
    settings: AppSettings,
) -> Result<AppSettings, SettingsError> {
    run(app, move |backend| storage::save_to(backend, &settings)).await
}

/// Delete persisted settings and return the app to onboarding.
#[tauri::command]
pub async fn reset_settings(app: AppHandle) -> Result<(), SettingsError> {
    run(app, |backend| storage::reset(backend)).await
}
