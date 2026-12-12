//! Persisted settings: location, calculation and notification preferences, and recovery.
//!
//! - [`model`] holds the serializable IPC types.
//! - [`validate`] enforces the ranges the prayer engine needs.
//! - [`storage`] reads and writes the store plugin behind a testable backend.
//! - [`commands`] exposes async Tauri wrappers.

pub(crate) mod commands;
mod error;
mod model;
mod storage;
mod validate;

pub use error::{SettingsError, SettingsErrorCode};
pub use model::{
    AdhanPreferences, AppSettings, CalculationPreferences, DesktopPreferences, Language,
    LocationSelection, NotificationPreferences, WindowCloseBehavior,
};
pub(crate) use validate::{CUSTOM_SOUND_EXTENSIONS, custom_sound_name, is_valid_custom_sound};

use tauri::{AppHandle, Runtime};

/// Load persisted settings from a background task such as the tray updater.
pub(crate) fn load_current<R: Runtime>(
    app: &AppHandle<R>,
) -> Result<Option<AppSettings>, SettingsError> {
    storage::load_from(&storage::StoreBackend::new(app.clone()))
}
