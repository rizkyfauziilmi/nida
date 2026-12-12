//! Settings persistence built on the official store plugin.
//!
//! The plugin writes to the app **data** directory. Rust owns the file; the
//! webview never receives a filesystem capability.
//!
//! The pure [`load_from`], [`save_to`], and [`reset`] functions take a
//! [`SettingsBackend`] so they can be tested without a Tauri runtime.

use std::io::ErrorKind;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Runtime};
use tauri_plugin_store::StoreExt;

use super::error::SettingsError;
use super::model::AppSettings;
use super::validate::validate;

pub const SETTINGS_FILE: &str = "settings.json";
const SETTINGS_KEY: &str = "settings";
/// Bump this when the persisted shape changes and add a migration.
pub const SETTINGS_VERSION: u32 = 7;
const FIRST_SETTINGS_VERSION: u32 = 1;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PersistedSettings {
    version: u32,
    settings: AppSettings,
}

/// Minimal storage contract, implemented by the store plugin and by tests.
pub trait SettingsBackend {
    fn read(&self) -> Result<Option<Value>, SettingsError>;
    fn write(&self, value: &Value) -> Result<(), SettingsError>;
    fn clear(&self) -> Result<(), SettingsError>;
}

/// Load settings, returning `None` when onboarding has not run yet.
pub fn load_from(backend: &dyn SettingsBackend) -> Result<Option<AppSettings>, SettingsError> {
    let Some(value) = backend.read()? else {
        return Ok(None);
    };

    let persisted: PersistedSettings = serde_json::from_value(value)
        .map_err(|error| SettingsError::corrupt(format!("settings could not be read: {error}")))?;

    if !(FIRST_SETTINGS_VERSION..=SETTINGS_VERSION).contains(&persisted.version) {
        return Err(SettingsError::unsupported_version(format!(
            "settings version {} is not supported (expected {SETTINGS_VERSION})",
            persisted.version
        )));
    }

    validate(&persisted.settings)?;

    if persisted.version < SETTINGS_VERSION {
        return save_to(backend, &persisted.settings).map(Some);
    }

    Ok(Some(persisted.settings))
}

/// Validate and write settings. Validation happens before the write so an
/// invalid value never reaches disk.
pub fn save_to(
    backend: &dyn SettingsBackend,
    settings: &AppSettings,
) -> Result<AppSettings, SettingsError> {
    validate(settings)?;

    let persisted = PersistedSettings {
        version: SETTINGS_VERSION,
        settings: settings.clone(),
    };
    let value = serde_json::to_value(&persisted).map_err(|error| {
        SettingsError::storage(format!("settings could not be encoded: {error}"))
    })?;

    backend.write(&value)?;

    Ok(settings.clone())
}

/// Remove persisted settings. Used by the recovery screen and the reset action.
pub fn reset(backend: &dyn SettingsBackend) -> Result<(), SettingsError> {
    backend.clear()
}

/// Store-plugin backend.
pub struct StoreBackend<R: Runtime> {
    app: AppHandle<R>,
}

impl<R: Runtime> StoreBackend<R> {
    pub fn new(app: AppHandle<R>) -> Self {
        Self { app }
    }
}

impl<R: Runtime> SettingsBackend for StoreBackend<R> {
    fn read(&self) -> Result<Option<Value>, SettingsError> {
        let store = self.app.store(SETTINGS_FILE).map_err(map_store_error)?;

        Ok(store.get(SETTINGS_KEY))
    }

    fn write(&self, value: &Value) -> Result<(), SettingsError> {
        let store = self.app.store(SETTINGS_FILE).map_err(map_store_error)?;

        store.set(SETTINGS_KEY, value.clone());
        store.save().map_err(map_store_error)
    }

    fn clear(&self) -> Result<(), SettingsError> {
        match self.app.store(SETTINGS_FILE) {
            Ok(store) => {
                store.delete(SETTINGS_KEY);
                store.save().map_err(map_store_error)
            }
            // A corrupt file makes `store` fail before the key can be deleted,
            // so remove the file itself. Resetting is explicitly destructive
            // and only runs after the user confirms.
            Err(_) => {
                let path = tauri_plugin_store::resolve_store_path(&self.app, SETTINGS_FILE)
                    .map_err(map_store_error)?;

                match std::fs::remove_file(&path) {
                    Ok(()) => Ok(()),
                    Err(error) if error.kind() == ErrorKind::NotFound => Ok(()),
                    Err(error) => Err(SettingsError::storage(format!(
                        "could not remove {}: {error}",
                        path.display()
                    ))),
                }
            }
        }
    }
}

fn map_store_error(error: tauri_plugin_store::Error) -> SettingsError {
    match &error {
        tauri_plugin_store::Error::Json(_) | tauri_plugin_store::Error::Deserialize(_) => {
            SettingsError::corrupt(format!("settings file could not be read: {error}"))
        }
        _ => SettingsError::storage(format!("settings storage failed: {error}")),
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Mutex;

    use serde_json::json;

    use crate::prayer::{CalculationMethod, Prayer};
    use crate::settings::error::SettingsErrorCode;
    use crate::settings::model::{CalculationPreferences, LocationSelection};

    use super::*;

    #[derive(Default)]
    struct MemoryBackend {
        value: Mutex<Option<Value>>,
    }

    impl SettingsBackend for MemoryBackend {
        fn read(&self) -> Result<Option<Value>, SettingsError> {
            Ok(self.value.lock().expect("memory backend lock").clone())
        }

        fn write(&self, value: &Value) -> Result<(), SettingsError> {
            *self.value.lock().expect("memory backend lock") = Some(value.clone());
            Ok(())
        }

        fn clear(&self) -> Result<(), SettingsError> {
            *self.value.lock().expect("memory backend lock") = None;
            Ok(())
        }
    }

    fn settings() -> AppSettings {
        AppSettings {
            language: Default::default(),
            location: LocationSelection {
                city_id: Some(1_642_911),
                label: "Jakarta, Indonesia".to_string(),
                latitude: -6.21462,
                longitude: 106.84513,
                timezone: "Asia/Jakarta".to_string(),
            },
            calculation: CalculationPreferences::default(),
            notifications: Default::default(),
            adhan: Default::default(),
            desktop: Default::default(),
        }
    }

    #[test]
    fn missing_settings_return_none() {
        let backend = MemoryBackend::default();

        assert_eq!(load_from(&backend).expect("load should succeed"), None);
    }

    #[test]
    fn saved_settings_round_trip() {
        let backend = MemoryBackend::default();
        let settings = settings();

        save_to(&backend, &settings).expect("save should succeed");

        assert_eq!(
            load_from(&backend).expect("load should succeed"),
            Some(settings)
        );
    }

    #[test]
    fn saves_notification_and_adhan_preferences() {
        let backend = MemoryBackend::default();
        let mut settings = settings();
        settings.notifications.enabled = false;
        settings.notifications.pre_reminder_enabled = false;
        settings.notifications.pre_reminder_minutes = 15;
        settings.adhan.enabled = true;
        settings.adhan.pause_media = true;
        settings.adhan.volume = 45;
        settings.adhan.muted_prayers = vec![Prayer::Asr];

        save_to(&backend, &settings).expect("save should succeed");

        assert_eq!(
            load_from(&backend).expect("load should succeed"),
            Some(settings)
        );
    }

    #[test]
    fn migrates_version_one_settings_without_losing_existing_choices() {
        let backend = MemoryBackend::default();
        let mut legacy_settings = settings();
        legacy_settings.calculation.method = CalculationMethod::Egyptian;
        let mut legacy_settings =
            serde_json::to_value(legacy_settings).expect("legacy settings should serialize");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("language");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("notifications");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("desktop");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("adhan");
        backend
            .write(&json!({
                "version": FIRST_SETTINGS_VERSION,
                "settings": legacy_settings
            }))
            .expect("legacy settings should be written");

        let migrated = load_from(&backend)
            .expect("migration should succeed")
            .expect("settings should exist");
        let stored = backend
            .read()
            .expect("read should succeed")
            .expect("migrated settings should be stored");

        assert_eq!(migrated.calculation.method, CalculationMethod::Egyptian);
        assert_eq!(migrated.language, super::super::model::Language::En);
        assert_eq!(migrated.notifications, Default::default());
        assert_eq!(stored["version"], json!(SETTINGS_VERSION));
    }

    #[test]
    fn migrates_version_two_settings_with_desktop_defaults() {
        let backend = MemoryBackend::default();
        let mut legacy_settings =
            serde_json::to_value(settings()).expect("legacy settings should serialize");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("desktop");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("adhan");
        backend
            .write(&json!({ "version": 2, "settings": legacy_settings }))
            .expect("legacy settings should be written");

        let migrated = load_from(&backend)
            .expect("migration should succeed")
            .expect("settings should exist");
        let stored = backend
            .read()
            .expect("read should succeed")
            .expect("migrated settings should be stored");

        assert_eq!(migrated.desktop, Default::default());
        assert_eq!(stored["version"], json!(SETTINGS_VERSION));
    }

    #[test]
    fn migrates_version_three_with_adhan_defaults() {
        let backend = MemoryBackend::default();
        let mut legacy_settings =
            serde_json::to_value(settings()).expect("legacy settings should serialize");
        legacy_settings
            .as_object_mut()
            .expect("settings should be an object")
            .remove("adhan");
        backend
            .write(&json!({ "version": 3, "settings": legacy_settings }))
            .expect("legacy settings should be written");

        let migrated = load_from(&backend)
            .expect("migration should succeed")
            .expect("settings should exist");
        let stored = backend
            .read()
            .expect("read should succeed")
            .expect("migrated settings should be stored");

        assert_eq!(migrated.adhan, Default::default());
        assert_eq!(migrated.notifications, Default::default());
        assert_eq!(migrated.desktop, Default::default());
        assert_eq!(stored["version"], json!(SETTINGS_VERSION));
    }

    #[test]
    fn migrates_version_five_with_media_pause_off() {
        let backend = MemoryBackend::default();
        let mut legacy_settings =
            serde_json::to_value(settings()).expect("legacy settings should serialize");
        legacy_settings["adhan"]
            .as_object_mut()
            .expect("adhan should be an object")
            .remove("pauseMedia");
        backend
            .write(&json!({ "version": 5, "settings": legacy_settings }))
            .expect("legacy settings should be written");

        let migrated = load_from(&backend)
            .expect("migration should succeed")
            .expect("settings should exist");
        let stored = backend
            .read()
            .expect("read should succeed")
            .expect("migrated settings should be stored");

        assert!(!migrated.adhan.pause_media);
        assert_eq!(stored["version"], json!(SETTINGS_VERSION));
        assert_eq!(stored["settings"]["adhan"]["pauseMedia"], json!(false));
    }

    #[test]
    fn migrates_version_six_with_bundled_adhan_sound() {
        let backend = MemoryBackend::default();
        let mut legacy_settings =
            serde_json::to_value(settings()).expect("legacy settings should serialize");
        legacy_settings["adhan"]
            .as_object_mut()
            .expect("adhan should be an object")
            .remove("customSound");
        backend
            .write(&json!({ "version": 6, "settings": legacy_settings }))
            .expect("legacy settings should be written");

        let migrated = load_from(&backend)
            .expect("migration should succeed")
            .expect("settings should exist");
        let stored = backend
            .read()
            .expect("read should succeed")
            .expect("migrated settings should be stored");

        assert_eq!(migrated.adhan.custom_sound, None);
        assert_eq!(stored["version"], json!(SETTINGS_VERSION));
        assert_eq!(stored["settings"]["adhan"]["customSound"], json!(null));
    }

    #[test]
    fn persisted_shape_has_a_version_and_key() {
        let backend = MemoryBackend::default();

        save_to(&backend, &settings()).expect("save should succeed");

        let value = backend
            .read()
            .expect("read should succeed")
            .expect("value should exist");

        assert_eq!(value["version"], json!(SETTINGS_VERSION));
        assert_eq!(
            value["settings"]["location"]["label"],
            json!("Jakarta, Indonesia")
        );
    }

    #[test]
    fn corrupt_settings_are_reported() {
        let backend = MemoryBackend::default();
        backend
            .write(&json!({ "version": SETTINGS_VERSION, "settings": "nope" }))
            .expect("write should succeed");

        let error = load_from(&backend).expect_err("corrupt settings must fail");

        assert_eq!(error.code, SettingsErrorCode::Corrupt);
    }

    #[test]
    fn newer_versions_are_rejected() {
        let backend = MemoryBackend::default();
        backend
            .write(&json!({
                "version": SETTINGS_VERSION + 1,
                "settings": settings()
            }))
            .expect("write should succeed");

        let error = load_from(&backend).expect_err("newer version must fail");

        assert_eq!(error.code, SettingsErrorCode::UnsupportedVersion);
    }

    #[test]
    fn invalid_settings_are_not_written() {
        let backend = MemoryBackend::default();
        let mut settings = settings();
        settings.location.latitude = 91.0;

        let error = save_to(&backend, &settings).expect_err("save must fail");

        assert_eq!(error.code, SettingsErrorCode::InvalidLocation);
        assert_eq!(backend.read().expect("read should succeed"), None);
    }

    #[test]
    fn reset_clears_the_value() {
        let backend = MemoryBackend::default();
        save_to(&backend, &settings()).expect("save should succeed");

        reset(&backend).expect("reset should succeed");

        assert_eq!(load_from(&backend).expect("load should succeed"), None);
    }

    #[test]
    fn saved_settings_keep_their_calculation_choice() {
        let backend = MemoryBackend::default();
        let mut settings = settings();
        settings.calculation.method = CalculationMethod::Egyptian;

        save_to(&backend, &settings).expect("save should succeed");
        let loaded = load_from(&backend)
            .expect("load should succeed")
            .expect("settings should exist");

        assert_eq!(loaded.calculation.method, CalculationMethod::Egyptian);
    }
}
