//! Thin Tauri command wrappers. All logic lives in [`super::engine`].

use super::config::PrayerTimesRequest;
use super::engine::calculate;
use super::error::CommandError;
use super::model::PrayerTimesResponse;

/// Calculate the daily prayer times for a location and civil date.
#[tauri::command]
pub fn get_prayer_times(request: PrayerTimesRequest) -> Result<PrayerTimesResponse, CommandError> {
    calculate(request)
}
