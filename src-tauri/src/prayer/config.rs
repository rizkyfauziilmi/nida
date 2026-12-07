//! Request validation and mapping to engine parameters.

use chrono::{Datelike, NaiveDate};
use chrono_tz::Tz;
use mawaqit::{Configuration, Coordinates, Parameters, TimeAdjustment};
use serde::Deserialize;

use super::error::{CommandError, ErrorCode};
use super::model::{
    Adjustments, CalculationMethod, CustomAngles, HighLatitudeRule, Madhab, PolarEstimation,
    Rounding,
};

const MIN_YEAR: i32 = 1900;
const MAX_YEAR: i32 = 2100;
pub(crate) const MAX_ADJUSTMENT_MINUTES: i64 = 60;
pub(crate) const MAX_TWILIGHT_ANGLE: f64 = 30.0;

/// Input accepted by `get_prayer_times`.
///
/// All fields are camelCase in JSON so the TypeScript side can use the same
/// names. `date` is the civil date in `timezone`, not the UTC date.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrayerTimesRequest {
    pub date: String,
    pub latitude: f64,
    pub longitude: f64,
    pub timezone: String,
    #[serde(default)]
    pub method: CalculationMethod,
    #[serde(default)]
    pub madhab: Madhab,
    #[serde(default)]
    pub high_latitude_rule: HighLatitudeRule,
    #[serde(default)]
    pub polar_estimation: PolarEstimation,
    /// `None` keeps the rounding authored by the selected method (for
    /// example Singapore rounds up). Set a value to override it.
    #[serde(default)]
    pub rounding: Option<Rounding>,
    #[serde(default)]
    pub adjustments_minutes: Adjustments,
    /// Required for [`CalculationMethod::Other`], rejected otherwise.
    #[serde(default)]
    pub custom_angles: Option<CustomAngles>,
}

/// Inputs that have passed validation and are ready for the engine.
#[derive(Debug)]
pub(crate) struct ValidatedRequest {
    pub date: NaiveDate,
    pub coordinates: Coordinates,
    pub timezone: Tz,
    pub parameters: Parameters,
}

/// Validate every field and build deterministic engine parameters.
pub(crate) fn validate(request: &PrayerTimesRequest) -> Result<ValidatedRequest, CommandError> {
    let date = parse_date(&request.date)?;
    let coordinates = parse_coordinates(request.latitude, request.longitude)?;
    let timezone = parse_timezone(&request.timezone)?;
    validate_adjustments(&request.adjustments_minutes)?;

    let method = match (request.method, request.custom_angles) {
        (CalculationMethod::Other, Some(angles)) => {
            validate_custom_angles(angles)?;
            Configuration::new(angles.fajr, angles.isha)
        }
        (CalculationMethod::Other, None) => {
            return Err(CommandError::new(
                ErrorCode::InvalidCustomAngles,
                "method \"other\" requires customAngles with fajr and isha angles",
            ));
        }
        // Kemenag RI: Fajr 20°, Isha 18°, with a two-minute ihtiyati margin
        // added to every prayer and subtracted from sunrise.
        (CalculationMethod::Kemenag, None) => {
            Configuration::new(20.0, 18.0).method_adjustments(TimeAdjustment {
                fajr: 2,
                sunrise: -2,
                dhuhr: 2,
                asr: 2,
                maghrib: 2,
                isha: 2,
            })
        }
        (_, Some(_)) => {
            return Err(CommandError::new(
                ErrorCode::UnexpectedCustomAngles,
                "customAngles is only allowed when method is \"other\"",
            ));
        }
        (method, None) => Configuration::from_method(method.into()),
    };

    let adjustments = TimeAdjustment {
        fajr: request.adjustments_minutes.fajr,
        sunrise: request.adjustments_minutes.sunrise,
        dhuhr: request.adjustments_minutes.dhuhr,
        asr: request.adjustments_minutes.asr,
        maghrib: request.adjustments_minutes.maghrib,
        isha: request.adjustments_minutes.isha,
    };

    let mut configuration = method
        .madhab(request.madhab.into())
        .high_latitude_rule(request.high_latitude_rule.into())
        .polar_estimation(request.polar_estimation.into())
        .adjustments(adjustments);

    if let Some(rounding) = request.rounding {
        configuration = configuration.rounding(rounding.into());
    }

    Ok(ValidatedRequest {
        date,
        coordinates,
        timezone,
        parameters: configuration.build(),
    })
}

fn parse_date(value: &str) -> Result<NaiveDate, CommandError> {
    let date = NaiveDate::parse_from_str(value, "%Y-%m-%d").map_err(|_| {
        CommandError::new(
            ErrorCode::InvalidDate,
            format!("date must be a valid YYYY-MM-DD value, got {value:?}"),
        )
    })?;

    if date.format("%Y-%m-%d").to_string() != value {
        return Err(CommandError::new(
            ErrorCode::InvalidDate,
            format!("date must use the YYYY-MM-DD format, got {value:?}"),
        ));
    }

    if !(MIN_YEAR..=MAX_YEAR).contains(&date.year()) {
        return Err(CommandError::new(
            ErrorCode::InvalidDate,
            format!("date must be between {MIN_YEAR} and {MAX_YEAR}, got {value:?}"),
        ));
    }

    Ok(date)
}

fn parse_coordinates(latitude: f64, longitude: f64) -> Result<Coordinates, CommandError> {
    if !latitude.is_finite() || !(-90.0..=90.0).contains(&latitude) {
        return Err(CommandError::new(
            ErrorCode::InvalidCoordinates,
            format!("latitude must be a finite number between -90 and 90, got {latitude}"),
        ));
    }

    if !longitude.is_finite() || !(-180.0..=180.0).contains(&longitude) {
        return Err(CommandError::new(
            ErrorCode::InvalidCoordinates,
            format!("longitude must be a finite number between -180 and 180, got {longitude}"),
        ));
    }

    Ok(Coordinates::new(latitude, longitude))
}

fn parse_timezone(value: &str) -> Result<Tz, CommandError> {
    value.parse::<Tz>().map_err(|_| {
        CommandError::new(
            ErrorCode::InvalidTimezone,
            format!("unknown IANA timezone: {value:?}"),
        )
    })
}

fn validate_adjustments(adjustments: &Adjustments) -> Result<(), CommandError> {
    let values = [
        ("fajr", adjustments.fajr),
        ("sunrise", adjustments.sunrise),
        ("dhuhr", adjustments.dhuhr),
        ("asr", adjustments.asr),
        ("maghrib", adjustments.maghrib),
        ("isha", adjustments.isha),
    ];

    for (name, minutes) in values {
        if !(-MAX_ADJUSTMENT_MINUTES..=MAX_ADJUSTMENT_MINUTES).contains(&minutes) {
            return Err(CommandError::new(
                ErrorCode::InvalidAdjustment,
                format!(
                    "{name} adjustment must be between -{MAX_ADJUSTMENT_MINUTES} and \
                     {MAX_ADJUSTMENT_MINUTES} minutes, got {minutes}"
                ),
            ));
        }
    }

    Ok(())
}

fn validate_custom_angles(angles: CustomAngles) -> Result<(), CommandError> {
    for (name, value) in [("fajr", angles.fajr), ("isha", angles.isha)] {
        if !value.is_finite() || !(0.0..=MAX_TWILIGHT_ANGLE).contains(&value) {
            return Err(CommandError::new(
                ErrorCode::InvalidCustomAngles,
                format!(
                    "{name} angle must be a finite number between 0 and \
                     {MAX_TWILIGHT_ANGLE} degrees, got {value}"
                ),
            ));
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request() -> PrayerTimesRequest {
        PrayerTimesRequest {
            date: "2026-12-04".to_string(),
            latitude: -6.2088,
            longitude: 106.8456,
            timezone: "Asia/Jakarta".to_string(),
            method: CalculationMethod::MuslimWorldLeague,
            madhab: Madhab::Shafi,
            high_latitude_rule: HighLatitudeRule::Recommended,
            polar_estimation: PolarEstimation::NearestLatitude,
            rounding: None,
            adjustments_minutes: Adjustments::default(),
            custom_angles: None,
        }
    }

    #[test]
    fn accepts_a_valid_request() {
        let validated = validate(&request()).expect("request should be valid");

        assert_eq!(validated.date.to_string(), "2026-12-04");
        assert_eq!(validated.coordinates.latitude, -6.2088);
        assert_eq!(validated.coordinates.longitude, 106.8456);
        assert_eq!(validated.timezone, chrono_tz::Asia::Jakarta);
        assert_eq!(
            validated.parameters.method(),
            mawaqit::Method::MuslimWorldLeague
        );
        assert_eq!(validated.parameters.madhab(), mawaqit::Madhab::Shafi);
        assert_eq!(
            validated.parameters.high_latitude_rule(),
            mawaqit::HighLatitudeRule::Recommended
        );
        assert_eq!(
            validated.parameters.polar_estimation(),
            Some(mawaqit::PolarEstimation::NearestLatitude)
        );
    }

    #[test]
    fn keeps_the_method_authored_rounding_when_omitted() {
        let mut input = request();
        input.method = CalculationMethod::Singapore;

        let validated = validate(&input).expect("request should be valid");

        assert_eq!(validated.parameters.rounding(), mawaqit::Rounding::Up);
    }

    #[test]
    fn explicit_rounding_overrides_the_method_default() {
        let mut input = request();
        input.method = CalculationMethod::Singapore;
        input.rounding = Some(Rounding::Nearest);

        let validated = validate(&input).expect("request should be valid");

        assert_eq!(validated.parameters.rounding(), mawaqit::Rounding::Nearest);
    }

    #[test]
    fn kemenag_uses_authority_angles_and_ihtiyati() {
        let mut input = request();
        input.method = CalculationMethod::Kemenag;

        let validated = validate(&input).expect("kemenag should be valid");
        let adjustments = validated.parameters.method_adjustments();

        assert_eq!(validated.parameters.fajr_angle(), 20.0);
        assert_eq!(validated.parameters.isha_angle(), 18.0);
        assert_eq!(adjustments.fajr, 2);
        assert_eq!(adjustments.sunrise, -2);
        assert_eq!(adjustments.dhuhr, 2);
        assert_eq!(adjustments.asr, 2);
        assert_eq!(adjustments.maghrib, 2);
        assert_eq!(adjustments.isha, 2);
    }

    #[test]
    fn custom_method_requires_angles() {
        let mut input = request();
        input.method = CalculationMethod::Other;

        let error = validate(&input).expect_err("custom method needs angles");

        assert_eq!(error.code, ErrorCode::InvalidCustomAngles);
    }

    #[test]
    fn custom_angles_are_mapped_to_the_engine() {
        let mut input = request();
        input.method = CalculationMethod::Other;
        input.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });

        let validated = validate(&input).expect("custom angles should be valid");

        assert_eq!(validated.parameters.method(), mawaqit::Method::Other);
        assert_eq!(validated.parameters.fajr_angle(), 20.0);
        assert_eq!(validated.parameters.isha_angle(), 18.0);
    }

    #[test]
    fn custom_angles_are_rejected_for_named_methods() {
        let mut input = request();
        input.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });

        let error = validate(&input).expect_err("custom angles are only for other");

        assert_eq!(error.code, ErrorCode::UnexpectedCustomAngles);
    }

    #[test]
    fn rejects_out_of_range_custom_angles() {
        let mut input = request();
        input.method = CalculationMethod::Other;
        input.custom_angles = Some(CustomAngles {
            fajr: 31.0,
            isha: 18.0,
        });

        let error = validate(&input).expect_err("angle above 30 must fail");

        assert_eq!(error.code, ErrorCode::InvalidCustomAngles);
    }

    #[test]
    fn rejects_non_finite_coordinates() {
        for (latitude, longitude) in [
            (f64::NAN, 0.0),
            (f64::INFINITY, 0.0),
            (91.0, 0.0),
            (0.0, 181.0),
            (0.0, f64::NEG_INFINITY),
        ] {
            let mut input = request();
            input.latitude = latitude;
            input.longitude = longitude;

            let error = validate(&input).expect_err("coordinates must be valid");

            assert_eq!(error.code, ErrorCode::InvalidCoordinates);
        }
    }

    #[test]
    fn rejects_invalid_dates() {
        for date in [
            "2026-02-30",
            "04-12-2026",
            "2026-1-4",
            "1899-12-31",
            "2101-01-01",
            "",
        ] {
            let mut input = request();
            input.date = date.to_string();

            let error = validate(&input).expect_err("date must be valid");

            assert_eq!(error.code, ErrorCode::InvalidDate);
        }
    }

    #[test]
    fn accepts_a_leap_day() {
        let mut input = request();
        input.date = "2028-02-29".to_string();

        validate(&input).expect("leap day should be valid");
    }

    #[test]
    fn rejects_unknown_timezones() {
        let mut input = request();
        input.timezone = "Asia/Jakrta".to_string();

        let error = validate(&input).expect_err("timezone must be IANA");

        assert_eq!(error.code, ErrorCode::InvalidTimezone);
    }

    #[test]
    fn rejects_extreme_adjustments() {
        let mut input = request();
        input.adjustments_minutes.fajr = 61;

        let error = validate(&input).expect_err("adjustment must be bounded");

        assert_eq!(error.code, ErrorCode::InvalidAdjustment);
    }

    #[test]
    fn request_deserializes_the_frontend_camel_case_shape() {
        let input: PrayerTimesRequest = serde_json::from_str(
            r#"{
                "date": "2026-12-04",
                "latitude": -6.2088,
                "longitude": 106.8456,
                "timezone": "Asia/Jakarta",
                "method": "singapore",
                "madhab": "shafi",
                "highLatitudeRule": "recommended",
                "polarEstimation": "nearestLatitude",
                "adjustmentsMinutes": { "fajr": -2 }
            }"#,
        )
        .expect("frontend payload must deserialize");

        assert_eq!(input.date, "2026-12-04");
        assert_eq!(input.method, CalculationMethod::Singapore);
        assert_eq!(input.madhab, Madhab::Shafi);
        assert_eq!(input.high_latitude_rule, HighLatitudeRule::Recommended);
        assert_eq!(input.polar_estimation, PolarEstimation::NearestLatitude);
        assert_eq!(input.adjustments_minutes.fajr, -2);
        assert_eq!(input.adjustments_minutes.dhuhr, 0);
        assert!(input.rounding.is_none());
        assert!(input.custom_angles.is_none());
    }
}
