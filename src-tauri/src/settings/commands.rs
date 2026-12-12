//! Thin async Tauri commands around the settings storage layer.

use serde_json::{Value, json};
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
    // Read the previous value first so the log can record only what moved.
    let result = run(app.clone(), move |backend| {
        let previous = storage::load_from(backend).ok().flatten();
        let saved = storage::save_to(backend, &settings)?;
        Ok((previous, saved))
    })
    .await;
    match &result {
        Ok((previous, saved)) => {
            crate::desktop::apply_adhan_preferences(&app, &saved.adhan);
            crate::desktop::settings_changed(&app);
            crate::logs::record(
                &app,
                crate::logs::LogLevel::Debug,
                crate::logs::LogSource::Settings,
                "Settings saved",
                Some(changed_settings(previous.as_ref(), saved)),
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
    result.map(|(_, saved)| saved)
}

/// Logged change set: only fields whose value moved, nested so the issue
/// sanitizer still recognises sensitive keys such as `latitude`.
fn changed_settings(previous: Option<&AppSettings>, next: &AppSettings) -> Value {
    let before = previous
        .and_then(|settings| serde_json::to_value(settings).ok())
        .unwrap_or_else(|| Value::Object(serde_json::Map::new()));
    let after = serde_json::to_value(next).unwrap_or(Value::Null);
    json!({ "changed": changed_value(&before, &after) })
}

fn changed_value(before: &Value, after: &Value) -> Value {
    let (Value::Object(before), Value::Object(after)) = (before, after) else {
        return json!({ "from": before, "to": after });
    };

    let mut changed = serde_json::Map::new();
    for (key, value) in after {
        if before.get(key) == Some(value) {
            continue;
        }
        changed.insert(
            key.clone(),
            match before.get(key) {
                Some(previous) => changed_value(previous, value),
                None => value.clone(),
            },
        );
    }
    Value::Object(changed)
}

/// Delete persisted settings and return the app to onboarding.
#[tauri::command]
pub async fn reset_settings(app: AppHandle) -> Result<(), SettingsError> {
    let result = run(app.clone(), |backend| storage::reset(backend)).await;
    match &result {
        Ok(()) => {
            crate::desktop::stop_audio(&app);
            crate::desktop::clear_custom_adhan_sound(&app);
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

#[cfg(test)]
mod tests {
    use super::changed_settings;
    use crate::settings::AppSettings;

    fn settings(patch: &str) -> AppSettings {
        let base = r#"{
            "language": "en",
            "location": {
                "cityId": 1642911,
                "label": "Jakarta, Indonesia",
                "latitude": -6.21462,
                "longitude": 106.84513,
                "timezone": "Asia/Jakarta"
            },
            "calculation": {
                "method": "muslimWorldLeague",
                "madhab": "shafi",
                "highLatitudeRule": "recommended",
                "polarEstimation": "nearestLatitude",
                "adjustmentsMinutes": {
                    "fajr": 0,
                    "sunrise": 0,
                    "dhuhr": 0,
                    "asr": 0,
                    "maghrib": 0,
                    "isha": 0
                }
            }
        }"#;
        let mut value: serde_json::Value =
            serde_json::from_str(base).expect("valid settings fixture");
        let patch: serde_json::Value = serde_json::from_str(patch).expect("valid settings patch");
        merge(&mut value, patch);
        serde_json::from_value(value).expect("valid settings")
    }

    fn merge(target: &mut serde_json::Value, patch: serde_json::Value) {
        let (serde_json::Value::Object(target), serde_json::Value::Object(patch)) = (target, patch)
        else {
            return;
        };
        for (key, value) in patch {
            match target.get_mut(&key) {
                Some(existing) if existing.is_object() && value.is_object() => {
                    merge(existing, value)
                }
                _ => {
                    target.insert(key, value);
                }
            }
        }
    }

    #[test]
    fn an_unchanged_save_logs_no_fields() {
        let previous = settings("{}");
        let details = changed_settings(Some(&previous), &settings("{}"));
        assert_eq!(details, serde_json::json!({ "changed": {} }));
    }

    #[test]
    fn only_the_changed_field_is_logged() {
        let previous = settings("{}");
        let next = settings(r#"{"calculation": {"madhab": "hanafi"}}"#);
        let details = changed_settings(Some(&previous), &next);

        assert_eq!(
            details,
            serde_json::json!({
                "changed": {
                    "calculation": {
                        "madhab": { "from": "shafi", "to": "hanafi" }
                    }
                }
            })
        );
    }

    #[test]
    fn sensitive_keys_keep_their_name_for_the_issue_mask() {
        let previous = settings("{}");
        let next = settings(r#"{"location": {"latitude": 3.139}}"#);
        let details = changed_settings(Some(&previous), &next);

        assert_eq!(details["changed"]["location"]["latitude"]["to"], 3.139);
        assert_eq!(details["changed"]["location"]["latitude"]["from"], -6.21462);
    }

    #[test]
    fn the_first_save_logs_every_field() {
        let details = changed_settings(None, &settings("{}"));
        assert_eq!(details["changed"]["location"]["latitude"], -6.21462);
        assert_eq!(
            details["changed"]["calculation"]["method"],
            "muslimWorldLeague"
        );
    }
}
