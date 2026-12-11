//! Pure prayer-time calculation: validation -> engine -> IPC response.

use chrono::SecondsFormat;
use mawaqit::{LatitudeSubstitutionReason, PrayerTimes, PrayerTimesError};

use super::config::{PrayerTimesRequest, ValidatedRequest, validate};
use super::error::{CommandError, ErrorCode};
use super::model::{Adjustments, Prayer, PrayerTime, PrayerTimesResponse, TimeStatus};

/// Calculate the six daily times for a validated request.
///
/// This function is pure: it uses only the values in `request`, never the
/// system clock, and makes no network calls.
pub fn calculate(request: PrayerTimesRequest) -> Result<PrayerTimesResponse, CommandError> {
    let validated = validate(&request)?;
    let schedule = resolve_schedule(&validated)?;

    if user_adjustment_crosses_civil_date(&schedule, &validated, &request.adjustments_minutes) {
        return Err(CommandError::new(
            ErrorCode::CalculationFailed,
            "a user adjustment moves a prayer outside the requested civil date",
        ));
    }

    let times: Vec<PrayerTime> = Prayer::ALL
        .iter()
        .map(|&prayer| {
            let instant = schedule.time(prayer.into());
            let local = instant.with_timezone(&validated.timezone);
            let status = schedule.status(prayer.into()).into();

            PrayerTime {
                prayer,
                local: local.to_rfc3339_opts(SecondsFormat::Secs, false),
                utc: instant.to_rfc3339_opts(SecondsFormat::Secs, true),
                epoch_ms: instant.timestamp_millis(),
                status: demote_for_user_adjustment(prayer, status, &request.adjustments_minutes),
            }
        })
        .collect();

    let mut notes = Vec::new();

    if times
        .iter()
        .any(|time| time.status == TimeStatus::Estimated)
    {
        notes.push(
            "Some times are estimated because the sun does not reach the required angle at this \
             latitude on this date."
                .to_string(),
        );
    }

    let reference_latitude = schedule.latitude_substitution().map(|substitution| {
        let reason = match substitution.reason {
            LatitudeSubstitutionReason::PolarEstimation => "polar estimation",
            LatitudeSubstitutionReason::NearestLatitude => "the nearest latitude with a normal day",
            LatitudeSubstitutionReason::MoonsightingSummerAnchor => {
                "the Moonsighting Committee summer anchor"
            }
            // `LatitudeSubstitutionReason` is `#[non_exhaustive]`.
            _ => "a latitude substitution",
        };

        notes.push(format!(
            "Times were calculated at reference latitude {:.3}° using {reason} instead of the \
                 requested {:.3}°.",
            substitution.reference_latitude, substitution.true_latitude
        ));

        substitution.reference_latitude
    });

    Ok(PrayerTimesResponse {
        date: validated.date.format("%Y-%m-%d").to_string(),
        timezone: request.timezone,
        method: request.method,
        madhab: request.madhab,
        times,
        notes,
        reference_latitude,
    })
}

/// Resolve the schedule whose local Dhuhr falls on the requested civil date.
///
/// The underlying engine treats the date argument as a UTC-midnight marker.
/// For locations whose civil date is far from their solar longitude (for
/// example `Pacific/Kiritimati`, UTC+14 but 157°W), that marker is one civil
/// day ahead or behind. Trying the neighbouring dates keeps the contract
/// honest: `date` always means the user's civil date, never a UTC date.
fn resolve_schedule(validated: &ValidatedRequest) -> Result<PrayerTimes, CommandError> {
    let schedule =
        PrayerTimes::try_new(validated.date, validated.coordinates, validated.parameters)
            .map_err(map_engine_error)?;

    if aligns_with_civil_date(&schedule, validated) {
        return Ok(schedule);
    }

    for candidate in [validated.date.pred_opt(), validated.date.succ_opt()]
        .into_iter()
        .flatten()
    {
        let schedule = PrayerTimes::try_new(candidate, validated.coordinates, validated.parameters)
            .map_err(map_engine_error)?;

        if aligns_with_civil_date(&schedule, validated) {
            return Ok(schedule);
        }
    }

    Err(CommandError::new(
        ErrorCode::CalculationFailed,
        "could not align the calculated schedule with the requested civil date",
    ))
}

fn aligns_with_civil_date(schedule: &PrayerTimes, validated: &ValidatedRequest) -> bool {
    schedule
        .time(Prayer::Dhuhr.into())
        .with_timezone(&validated.timezone)
        .date_naive()
        == validated.date
}

fn user_adjustment_crosses_civil_date(
    schedule: &PrayerTimes,
    validated: &ValidatedRequest,
    adjustments: &Adjustments,
) -> bool {
    Prayer::ALL.iter().any(|prayer| {
        let adjustment = match prayer {
            Prayer::Fajr => adjustments.fajr,
            Prayer::Sunrise => adjustments.sunrise,
            Prayer::Dhuhr => adjustments.dhuhr,
            Prayer::Asr => adjustments.asr,
            Prayer::Maghrib => adjustments.maghrib,
            Prayer::Isha => adjustments.isha,
        };
        if adjustment == 0 {
            return false;
        }

        let date = schedule
            .time((*prayer).into())
            .with_timezone(&validated.timezone)
            .date_naive();
        (adjustment > 0 && date > validated.date) || (adjustment < 0 && date < validated.date)
    })
}

fn demote_for_user_adjustment(
    prayer: Prayer,
    status: TimeStatus,
    adjustments: &Adjustments,
) -> TimeStatus {
    if status != TimeStatus::Actual {
        return status;
    }

    let minutes = match prayer {
        Prayer::Fajr => adjustments.fajr,
        Prayer::Sunrise => adjustments.sunrise,
        Prayer::Dhuhr => adjustments.dhuhr,
        Prayer::Asr => adjustments.asr,
        Prayer::Maghrib => adjustments.maghrib,
        Prayer::Isha => adjustments.isha,
    };

    if minutes == 0 {
        TimeStatus::Actual
    } else {
        TimeStatus::Alternative
    }
}

fn map_engine_error(error: PrayerTimesError) -> CommandError {
    let code = match error {
        PrayerTimesError::InvalidCoordinates => ErrorCode::InvalidCoordinates,
        PrayerTimesError::InvalidDate => ErrorCode::InvalidDate,
        PrayerTimesError::PolarDayNight => ErrorCode::PolarUnresolved,
        PrayerTimesError::TransitFailed => ErrorCode::CalculationFailed,
        PrayerTimesError::LocalRelativeEstimationNotApplicable => {
            ErrorCode::InvalidHighLatitudeRule
        }
        PrayerTimesError::AsrNotReachable => ErrorCode::AsrUnreachable,
        // `PrayerTimesError` is `#[non_exhaustive]`.
        _ => ErrorCode::CalculationFailed,
    };

    CommandError::new(code, error.to_string())
}

#[cfg(test)]
mod tests {
    use chrono::{DateTime, Timelike};

    use super::*;
    use crate::prayer::model::{
        Adjustments, CalculationMethod, CustomAngles, HighLatitudeRule, Madhab, PolarEstimation,
    };

    fn request(date: &str, latitude: f64, longitude: f64, timezone: &str) -> PrayerTimesRequest {
        PrayerTimesRequest {
            date: date.to_string(),
            latitude,
            longitude,
            timezone: timezone.to_string(),
            method: CalculationMethod::MuslimWorldLeague,
            madhab: Madhab::Shafi,
            high_latitude_rule: HighLatitudeRule::Recommended,
            polar_estimation: PolarEstimation::NearestLatitude,
            rounding: None,
            adjustments_minutes: Adjustments::default(),
            custom_angles: None,
        }
    }

    fn local_time(response: &PrayerTimesResponse, prayer: Prayer) -> DateTime<chrono::FixedOffset> {
        let time = response
            .times
            .iter()
            .find(|time| time.prayer == prayer)
            .expect("prayer must be present");

        DateTime::parse_from_rfc3339(&time.local).expect("local time must be RFC 3339")
    }

    fn minutes_since_midnight(time: DateTime<chrono::FixedOffset>) -> u32 {
        time.hour() * 60 + time.minute()
    }

    #[test]
    fn singapore_reference_times_match_the_engine_fixture() {
        let mut input = request(
            "2021-01-13",
            1.370844612058886,
            103.80145644060552,
            "Asia/Singapore",
        );
        input.method = CalculationMethod::Singapore;

        let response = calculate(input).expect("calculation should succeed");

        let expected = [
            (Prayer::Fajr, 5 * 60 + 50),
            (Prayer::Sunrise, 7 * 60 + 13),
            (Prayer::Dhuhr, 13 * 60 + 15),
            (Prayer::Asr, 16 * 60 + 39),
            (Prayer::Maghrib, 19 * 60 + 16),
            (Prayer::Isha, 20 * 60 + 30),
        ];

        for (prayer, expected_minutes) in expected {
            let actual = minutes_since_midnight(local_time(&response, prayer));
            assert!(
                actual.abs_diff(expected_minutes) <= 1,
                "{prayer:?} expected {expected_minutes} minutes after midnight, got {actual}"
            );
        }

        assert_eq!(response.date, "2021-01-13");
        assert_eq!(response.timezone, "Asia/Singapore");
        assert!(response.notes.is_empty());
        assert!(response.reference_latitude.is_none());
    }

    #[test]
    fn jakarta_uses_the_requested_civil_date_and_timezone() {
        let response = calculate(request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta"))
            .expect("calculation should succeed");

        assert_eq!(response.date, "2026-12-04");
        assert_eq!(response.times.len(), 6);

        for time in &response.times {
            let local = DateTime::parse_from_rfc3339(&time.local).expect("valid local time");
            assert_eq!(local.date_naive().to_string(), "2026-12-04");
            assert_eq!(local.offset().local_minus_utc(), 7 * 3600);

            let utc = DateTime::parse_from_rfc3339(&time.utc).expect("valid utc time");
            assert_eq!(utc.timestamp_millis(), time.epoch_ms);
        }

        let fajr = minutes_since_midnight(local_time(&response, Prayer::Fajr));
        let maghrib = minutes_since_midnight(local_time(&response, Prayer::Maghrib));
        assert!(fajr < maghrib);
    }

    #[test]
    fn rejects_an_adjustment_that_moves_isha_past_midnight() {
        let mut input = request("2026-06-15", 59.3293, 18.0686, "Europe/Stockholm");
        let baseline = calculate(input.clone()).expect("baseline should succeed");
        assert_eq!(
            local_time(&baseline, Prayer::Isha).date_naive().to_string(),
            input.date
        );

        input.adjustments_minutes.isha = 60;

        let error = calculate(input).expect_err("Isha must remain on the requested civil date");
        assert_eq!(error.code, ErrorCode::CalculationFailed);
    }

    #[test]
    fn new_york_spring_forward_keeps_the_civil_date_and_dst_offset() {
        let response = calculate(request("2026-03-08", 40.7128, -74.0060, "America/New_York"))
            .expect("calculation should succeed");

        let dhuhr = local_time(&response, Prayer::Dhuhr);
        assert_eq!(dhuhr.date_naive().to_string(), "2026-03-08");
        assert_eq!(dhuhr.offset().local_minus_utc(), -4 * 3600);
    }

    #[test]
    fn new_york_fall_back_keeps_the_civil_date_and_dst_offset() {
        let response = calculate(request("2026-11-01", 40.7128, -74.0060, "America/New_York"))
            .expect("calculation should succeed");

        let dhuhr = local_time(&response, Prayer::Dhuhr);
        assert_eq!(dhuhr.date_naive().to_string(), "2026-11-01");
        assert_eq!(dhuhr.offset().local_minus_utc(), -5 * 3600);
    }

    #[test]
    fn polar_summer_is_estimated_instead_of_failing() {
        let response = calculate(request("2026-06-21", 69.6492, 18.9553, "Europe/Oslo"))
            .expect("polar estimation should succeed");

        assert!(response.reference_latitude.is_some());
        assert!(!response.notes.is_empty());
        assert!(
            response
                .times
                .iter()
                .any(|time| time.status == TimeStatus::Estimated),
            "polar summer must report at least one estimated time"
        );
    }

    #[test]
    fn polar_winter_is_estimated_instead_of_failing() {
        let response = calculate(request("2026-12-21", 69.6492, 18.9553, "Europe/Oslo"))
            .expect("polar estimation should succeed");

        assert!(response.reference_latitude.is_some());
        assert!(!response.notes.is_empty());
    }

    #[test]
    fn southern_hemisphere_date_line_is_handled() {
        let response = calculate(request(
            "2026-12-04",
            -36.8485,
            174.7633,
            "Pacific/Auckland",
        ))
        .expect("calculation should succeed");

        for time in &response.times {
            let local = DateTime::parse_from_rfc3339(&time.local).expect("valid local time");
            assert_eq!(local.date_naive().to_string(), "2026-12-04");
        }
    }

    #[test]
    fn extreme_utc_offsets_keep_the_civil_date() {
        for (timezone, latitude, longitude) in [
            ("Pacific/Kiritimati", 1.8721, -157.4278),
            ("Pacific/Pago_Pago", -14.2756, -170.7020),
            ("Etc/GMT+12", 0.0, 179.9),
        ] {
            let response = calculate(request("2026-12-04", latitude, longitude, timezone))
                .unwrap_or_else(|error| panic!("{timezone} failed: {}", error.message));

            for time in &response.times {
                let local = DateTime::parse_from_rfc3339(&time.local).expect("valid local time");
                assert_eq!(
                    local.date_naive().to_string(),
                    "2026-12-04",
                    "{timezone} moved {time:?} to another civil date"
                );
            }
        }
    }

    #[test]
    fn leap_day_is_calculable() {
        let response = calculate(request("2028-02-29", -6.2088, 106.8456, "Asia/Jakarta"))
            .expect("leap day should be calculable");

        assert_eq!(response.date, "2028-02-29");
        assert_eq!(response.times.len(), 6);
    }

    #[test]
    fn adjustments_shift_times_and_mark_them_alternative() {
        let baseline = calculate(request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta"))
            .expect("baseline should succeed");

        let mut adjusted_request = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        adjusted_request.adjustments_minutes.fajr = 5;

        let adjusted = calculate(adjusted_request).expect("adjusted calculation should succeed");

        let baseline_fajr = baseline
            .times
            .iter()
            .find(|time| time.prayer == Prayer::Fajr)
            .expect("fajr present");
        let adjusted_fajr = adjusted
            .times
            .iter()
            .find(|time| time.prayer == Prayer::Fajr)
            .expect("fajr present");

        assert_eq!(
            adjusted_fajr.epoch_ms - baseline_fajr.epoch_ms,
            5 * 60 * 1000
        );
        assert_eq!(adjusted_fajr.status, TimeStatus::Alternative);
    }

    #[test]
    fn adjustments_to_sunrise_and_dhuhr_are_also_marked_alternative() {
        let mut input = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        input.adjustments_minutes.sunrise = -2;
        input.adjustments_minutes.dhuhr = 1;

        let response = calculate(input).expect("adjusted calculation should succeed");

        let sunrise = response
            .times
            .iter()
            .find(|time| time.prayer == Prayer::Sunrise)
            .expect("sunrise present");
        let dhuhr = response
            .times
            .iter()
            .find(|time| time.prayer == Prayer::Dhuhr)
            .expect("dhuhr present");

        assert_eq!(sunrise.status, TimeStatus::Alternative);
        assert_eq!(dhuhr.status, TimeStatus::Alternative);
    }

    #[test]
    fn every_named_method_can_be_selected() {
        let methods = [
            CalculationMethod::MuslimWorldLeague,
            CalculationMethod::Egyptian,
            CalculationMethod::Karachi,
            CalculationMethod::UmmAlQura,
            CalculationMethod::Dubai,
            CalculationMethod::MoonsightingCommittee,
            CalculationMethod::NorthAmerica,
            CalculationMethod::Kuwait,
            CalculationMethod::Qatar,
            CalculationMethod::Singapore,
            CalculationMethod::Tehran,
            CalculationMethod::Turkey,
            CalculationMethod::France,
            CalculationMethod::Algeria,
            CalculationMethod::Kemenag,
        ];

        for method in methods {
            let mut input = request("2026-06-21", -6.2088, 106.8456, "Asia/Jakarta");
            input.method = method;

            let response = calculate(input)
                .unwrap_or_else(|error| panic!("method {method:?} failed: {}", error.message));

            assert_eq!(response.method, method);
            assert_eq!(response.times.len(), 6);
        }
    }

    #[test]
    fn kemenag_adds_the_ihtiyati_margin() {
        let mut baseline_request = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        baseline_request.method = CalculationMethod::Other;
        baseline_request.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });

        let baseline = calculate(baseline_request).expect("baseline should succeed");

        let mut kemenag_request = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        kemenag_request.method = CalculationMethod::Kemenag;

        let kemenag = calculate(kemenag_request).expect("kemenag should succeed");

        for (prayer, expected_minutes) in [
            (Prayer::Fajr, 2),
            (Prayer::Sunrise, -2),
            (Prayer::Dhuhr, 2),
            (Prayer::Asr, 2),
            (Prayer::Maghrib, 2),
            (Prayer::Isha, 2),
        ] {
            let baseline_time = baseline
                .times
                .iter()
                .find(|time| time.prayer == prayer)
                .expect("baseline prayer present");
            let kemenag_time = kemenag
                .times
                .iter()
                .find(|time| time.prayer == prayer)
                .expect("kemenag prayer present");

            assert_eq!(
                kemenag_time.epoch_ms - baseline_time.epoch_ms,
                expected_minutes * 60 * 1000,
                "{prayer:?} ihtiyati mismatch"
            );
        }
    }

    #[test]
    fn custom_method_uses_the_supplied_angles() {
        let mut input = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        input.method = CalculationMethod::Other;
        input.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });

        let response = calculate(input).expect("custom method should succeed");

        assert_eq!(response.method, CalculationMethod::Other);
        assert_eq!(response.times.len(), 6);
    }

    #[test]
    fn response_serializes_to_the_frontend_contract() {
        let response = calculate(request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta"))
            .expect("calculation should succeed");

        let value = serde_json::to_value(&response).expect("response must serialize");

        assert_eq!(value["date"], "2026-12-04");
        assert_eq!(value["timezone"], "Asia/Jakarta");
        assert_eq!(value["method"], "muslimWorldLeague");
        assert_eq!(value["madhab"], "shafi");
        assert!(value["referenceLatitude"].is_null());
        assert!(value["notes"].is_array());

        let fajr = &value["times"][0];
        assert_eq!(fajr["prayer"], "fajr");
        assert_eq!(fajr["status"], "actual");
        assert!(fajr["local"].as_str().unwrap().contains("+07:00"));
        assert!(fajr["utc"].as_str().unwrap().ends_with('Z'));
        assert!(fajr["epochMs"].is_i64());
    }

    #[test]
    fn errors_serialize_with_a_stable_code() {
        let mut input = request("2026-12-04", -6.2088, 106.8456, "Asia/Jakarta");
        input.timezone = "Asia/Jakrta".to_string();

        let error = calculate(input).expect_err("timezone must be rejected");
        let value = serde_json::to_value(&error).expect("error must serialize");

        assert_eq!(value["code"], "invalid_timezone");
        assert!(value["message"].as_str().unwrap().contains("Asia/Jakrta"));
    }
}
