//! Thin Tauri command wrappers. All logic lives in [`super::engine`].

use serde_json::{Value, json};
use tauri::AppHandle;

use super::config::PrayerTimesRequest;
use super::engine::calculate;
use super::error::CommandError;
use super::model::PrayerTimesResponse;

/// Calculate the daily prayer times for a location and civil date.
#[tauri::command]
pub fn get_prayer_times(
    app: AppHandle,
    request: PrayerTimesRequest,
) -> Result<PrayerTimesResponse, CommandError> {
    let result = calculate(request);
    if let Err(error) = &result {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Prayer,
            "Prayer-time calculation failed",
            Some(json!({ "error": error.to_string() })),
        );
    } else if let Ok(response) = &result {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Debug,
            crate::logs::LogSource::Prayer,
            "Prayer-time calculation completed",
            Some(calculation_details(response)),
        );
    }
    result
}

/// Logged shape of a calculation. Drops the UTC and epoch mirrors of each
/// prayer because `local` already carries the same instant, and every entry is
/// kept in a size-capped log. Prayer, local time, and status stay so the UI can
/// still show high-latitude `estimated` or `alternative` results.
fn calculation_details(response: &PrayerTimesResponse) -> Value {
    let mut value = serde_json::to_value(response).unwrap_or(Value::Null);
    if let Some(times) = value.get_mut("times").and_then(Value::as_array_mut) {
        for time in times {
            if let Some(fields) = time.as_object_mut() {
                fields.remove("utc");
                fields.remove("epochMs");
            }
        }
    }
    value
}

#[cfg(test)]
mod tests {
    use super::calculation_details;
    use crate::prayer::{
        CalculationMethod, Madhab, Prayer, PrayerTime, PrayerTimesResponse, TimeStatus,
    };

    #[test]
    fn calculation_log_lists_each_time_and_status() {
        let response = PrayerTimesResponse {
            date: "2026-12-08".to_string(),
            timezone: "Asia/Jakarta".to_string(),
            method: CalculationMethod::MuslimWorldLeague,
            madhab: Madhab::Shafi,
            times: vec![
                PrayerTime {
                    prayer: Prayer::Fajr,
                    local: "2026-12-08T04:20:00+07:00".to_string(),
                    utc: "2026-12-07T21:20:00Z".to_string(),
                    epoch_ms: 0,
                    status: TimeStatus::Actual,
                },
                PrayerTime {
                    prayer: Prayer::Isha,
                    local: "2026-12-08T19:10:00+07:00".to_string(),
                    utc: "2026-12-08T12:10:00Z".to_string(),
                    epoch_ms: 1,
                    status: TimeStatus::Estimated,
                },
            ],
            notes: Vec::new(),
            reference_latitude: None,
        };

        let details = calculation_details(&response);
        assert_eq!(details["date"], "2026-12-08");
        assert_eq!(details["timezone"], "Asia/Jakarta");
        assert_eq!(details["method"], "muslimWorldLeague");
        assert_eq!(details["madhab"], "shafi");
        assert_eq!(details["times"][0]["prayer"], "fajr");
        assert_eq!(details["times"][0]["local"], "2026-12-08T04:20:00+07:00");
        assert_eq!(details["times"][0]["status"], "actual");
        assert_eq!(details["times"][1]["status"], "estimated");
        // Duplicated instants stay out of the size-capped log.
        assert!(details["times"][0].get("utc").is_none());
        assert!(details["times"][0].get("epochMs").is_none());
    }
}
