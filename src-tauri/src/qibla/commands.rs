//! Thin Tauri command wrapper. All logic lives in [`super::engine`].

use serde_json::json;
use tauri::AppHandle;

use super::engine::calculate;
use super::error::QiblaError;
use super::model::{QiblaRequest, QiblaResponse};

/// Calculate the bearing from true north to the Kaaba.
#[tauri::command]
pub fn get_qibla_direction(
    app: AppHandle,
    request: QiblaRequest,
) -> Result<QiblaResponse, QiblaError> {
    let result = calculate(request);
    if let Err(error) = &result {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Qibla,
            "Qibla calculation failed",
            Some(json!({ "error": error.to_string() })),
        );
    } else if let Ok(response) = &result {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Debug,
            crate::logs::LogSource::Qibla,
            "Qibla direction calculated",
            Some(json!({ "bearingDegrees": response.bearing_degrees })),
        );
    }
    result
}
