//! Thin Tauri command wrapper. All logic lives in [`super::engine`].

use super::engine::calculate;
use super::error::QiblaError;
use super::model::{QiblaRequest, QiblaResponse};

/// Calculate the bearing from true north to the Kaaba.
#[tauri::command]
pub fn get_qibla_direction(request: QiblaRequest) -> Result<QiblaResponse, QiblaError> {
    calculate(request)
}
