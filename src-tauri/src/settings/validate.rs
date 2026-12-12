//! Validation for persisted settings.
//!
//! Validation happens before anything is written, so a corrupted or
//! hand-edited file cannot silently move the app to an invalid state. The
//! ranges match [`crate::prayer`] so a saved setting is always calculable.

use chrono_tz::Tz;

use super::error::SettingsError;
use super::model::AppSettings;
use crate::prayer::CalculationMethod;
use crate::prayer::config::{MAX_ADJUSTMENT_MINUTES, MAX_TWILIGHT_ANGLE};

const MAX_LABEL_CHARS: usize = 120;

/// Imported Adhan recordings are renamed to this stem before they are stored.
pub(crate) const CUSTOM_SOUND_STEM: &str = "adhan-custom";
/// Decoders available in `rodio` for custom recordings.
pub(crate) const CUSTOM_SOUND_EXTENSIONS: &[&str] = &["ogg", "oga", "mp3", "wav"];

/// Store name for an imported recording, for example `adhan-custom.mp3`.
pub(crate) fn custom_sound_name(extension: &str) -> Option<String> {
    let extension = extension.to_ascii_lowercase();
    CUSTOM_SOUND_EXTENSIONS
        .contains(&extension.as_str())
        .then(|| format!("{CUSTOM_SOUND_STEM}.{extension}"))
}

/// A persisted custom sound must stay a bare file name with a supported
/// extension: the player joins it to the app's own audio directory.
pub(crate) fn is_valid_custom_sound(name: &str) -> bool {
    let Some(extension) = name
        .strip_prefix(CUSTOM_SOUND_STEM)
        .and_then(|rest| rest.strip_prefix('.'))
    else {
        return false;
    };

    !extension.is_empty() && custom_sound_name(extension).as_deref() == Some(name)
}

/// Check every persisted value that the engine depends on.
pub fn validate(settings: &AppSettings) -> Result<(), SettingsError> {
    validate_location(settings)?;
    validate_calculation(settings)?;
    validate_notifications(settings)?;
    validate_adhan(settings)?;

    Ok(())
}

fn validate_location(settings: &AppSettings) -> Result<(), SettingsError> {
    let location = &settings.location;
    let label = location.label.trim();

    if label.is_empty() {
        return Err(SettingsError::invalid_location(
            "location label must not be empty",
        ));
    }

    if label.chars().count() > MAX_LABEL_CHARS {
        return Err(SettingsError::invalid_location(format!(
            "location label must be at most {MAX_LABEL_CHARS} characters"
        )));
    }

    if location.city_id == Some(0) {
        return Err(SettingsError::invalid_location(
            "cityId must be a positive GeoNames id",
        ));
    }

    if !location.latitude.is_finite() || !(-90.0..=90.0).contains(&location.latitude) {
        return Err(SettingsError::invalid_location(format!(
            "latitude must be a finite number between -90 and 90, got {}",
            location.latitude
        )));
    }

    if !location.longitude.is_finite() || !(-180.0..=180.0).contains(&location.longitude) {
        return Err(SettingsError::invalid_location(format!(
            "longitude must be a finite number between -180 and 180, got {}",
            location.longitude
        )));
    }

    location.timezone.parse::<Tz>().map_err(|_| {
        SettingsError::invalid_timezone(format!("unknown IANA timezone: {:?}", location.timezone))
    })?;

    Ok(())
}

fn validate_notifications(settings: &AppSettings) -> Result<(), SettingsError> {
    if ![5, 10, 15, 30].contains(&settings.notifications.pre_reminder_minutes) {
        return Err(SettingsError::invalid_notifications(
            "pre-reminder minutes must be one of 5, 10, 15, or 30",
        ));
    }

    if ![5, 10, 15, 30].contains(&settings.notifications.end_reminder_minutes) {
        return Err(SettingsError::invalid_notifications(
            "end-reminder minutes must be one of 5, 10, 15, or 30",
        ));
    }

    Ok(())
}

fn validate_adhan(settings: &AppSettings) -> Result<(), SettingsError> {
    if settings.adhan.volume > 100 {
        return Err(SettingsError::invalid_adhan(
            "Adhan volume must be between 0 and 100",
        ));
    }

    if let Some(name) = &settings.adhan.custom_sound
        && !is_valid_custom_sound(name)
    {
        return Err(SettingsError::invalid_adhan(
            "custom Adhan sound must be a supported file name",
        ));
    }

    for (index, prayer) in settings.adhan.muted_prayers.iter().enumerate() {
        if *prayer == crate::prayer::Prayer::Sunrise
            || settings.adhan.muted_prayers[..index].contains(prayer)
        {
            return Err(SettingsError::invalid_adhan(
                "muted prayers must be unique daily prayers",
            ));
        }
    }

    Ok(())
}

fn validate_calculation(settings: &AppSettings) -> Result<(), SettingsError> {
    let calculation = &settings.calculation;

    let adjustments = [
        ("fajr", calculation.adjustments_minutes.fajr),
        ("sunrise", calculation.adjustments_minutes.sunrise),
        ("dhuhr", calculation.adjustments_minutes.dhuhr),
        ("asr", calculation.adjustments_minutes.asr),
        ("maghrib", calculation.adjustments_minutes.maghrib),
        ("isha", calculation.adjustments_minutes.isha),
    ];

    for (name, minutes) in adjustments {
        if !(-MAX_ADJUSTMENT_MINUTES..=MAX_ADJUSTMENT_MINUTES).contains(&minutes) {
            return Err(SettingsError::invalid_adjustment(format!(
                "{name} adjustment must be between -{MAX_ADJUSTMENT_MINUTES} and \
                 {MAX_ADJUSTMENT_MINUTES} minutes, got {minutes}"
            )));
        }
    }

    match (calculation.method, calculation.custom_angles) {
        (CalculationMethod::Other, Some(angles)) => {
            for (name, value) in [("fajr", angles.fajr), ("isha", angles.isha)] {
                if !value.is_finite() || !(0.0..=MAX_TWILIGHT_ANGLE).contains(&value) {
                    return Err(SettingsError::invalid_custom_angles(format!(
                        "{name} angle must be a finite number between 0 and \
                         {MAX_TWILIGHT_ANGLE} degrees, got {value}"
                    )));
                }
            }
        }
        (CalculationMethod::Other, None) => {
            return Err(SettingsError::invalid_custom_angles(
                "method \"other\" requires customAngles with fajr and isha angles",
            ));
        }
        (_, Some(_)) => {
            return Err(SettingsError::invalid_custom_angles(
                "customAngles is only allowed when method is \"other\"",
            ));
        }
        (_, None) => {}
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use crate::prayer::{CustomAngles, Madhab, Prayer};

    use super::super::model::{CalculationPreferences, LocationSelection};
    use super::*;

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
    fn accepts_default_settings() {
        validate(&settings()).expect("default settings should be valid");
    }

    #[test]
    fn accepts_kemenag_without_custom_angles() {
        let mut input = settings();
        input.calculation.method = CalculationMethod::Kemenag;

        validate(&input).expect("kemenag settings should be valid");
    }

    #[test]
    fn rejects_an_empty_label() {
        let mut input = settings();
        input.location.label = "   ".to_string();

        let error = validate(&input).expect_err("label must not be empty");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidLocation
        );
    }

    #[test]
    fn rejects_out_of_range_coordinates() {
        for (latitude, longitude) in [
            (91.0, 0.0),
            (-91.0, 0.0),
            (0.0, 181.0),
            (0.0, -181.0),
            (f64::NAN, 0.0),
            (0.0, f64::INFINITY),
        ] {
            let mut input = settings();
            input.location.latitude = latitude;
            input.location.longitude = longitude;

            let error = validate(&input).expect_err("coordinates must be valid");

            assert_eq!(
                error.code,
                super::super::error::SettingsErrorCode::InvalidLocation
            );
        }
    }

    #[test]
    fn rejects_an_unknown_timezone() {
        let mut input = settings();
        input.location.timezone = "Asia/Jakrta".to_string();

        let error = validate(&input).expect_err("timezone must be IANA");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidTimezone
        );
    }

    #[test]
    fn rejects_extreme_adjustments() {
        let mut input = settings();
        input.calculation.adjustments_minutes.isha = -61;

        let error = validate(&input).expect_err("adjustments must be bounded");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidAdjustment
        );
    }

    #[test]
    fn rejects_unsupported_pre_reminder_minutes() {
        let mut input = settings();
        input.notifications.pre_reminder_minutes = 7;

        let error = validate(&input).expect_err("pre-reminder minutes must use a preset");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidNotifications
        );
    }

    #[test]
    fn rejects_unsupported_end_reminder_minutes() {
        let mut input = settings();
        input.notifications.end_reminder_minutes = 7;

        let error = validate(&input).expect_err("end-reminder minutes must use a preset");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidNotifications
        );
    }

    #[test]
    fn rejects_invalid_adhan_preferences() {
        let mut input = settings();
        input.adhan.volume = 101;

        let error = validate(&input).expect_err("volume must not exceed 100");
        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidAdhan
        );

        input.adhan.volume = 70;
        input.adhan.muted_prayers = vec![Prayer::Sunrise];
        let error = validate(&input).expect_err("sunrise is not a prayer");
        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidAdhan
        );

        input.adhan.muted_prayers = vec![Prayer::Fajr, Prayer::Fajr];
        let error = validate(&input).expect_err("muted prayers must be unique");
        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidAdhan
        );
    }

    #[test]
    fn accepts_supported_custom_sound_names() {
        for name in [
            "adhan-custom.ogg",
            "adhan-custom.oga",
            "adhan-custom.mp3",
            "adhan-custom.wav",
        ] {
            let mut input = settings();
            input.adhan.custom_sound = Some(name.to_string());

            validate(&input).expect("supported custom sound should be valid");
        }
    }

    #[test]
    fn rejects_paths_and_unknown_custom_sound_formats() {
        for name in [
            "../adhan.ogg",
            "/home/user/adhan.ogg",
            "C:\\adhan.ogg",
            "adhan-custom.exe",
            "adhan-custom.ogg/../secret",
            "other.mp3",
        ] {
            let mut input = settings();
            input.adhan.custom_sound = Some(name.to_string());

            let error = validate(&input).expect_err("unsafe sound name must fail");

            assert_eq!(
                error.code,
                super::super::error::SettingsErrorCode::InvalidAdhan
            );
        }
    }

    #[test]
    fn custom_method_requires_angles() {
        let mut input = settings();
        input.calculation.method = CalculationMethod::Other;

        let error = validate(&input).expect_err("custom method needs angles");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidCustomAngles
        );
    }

    #[test]
    fn custom_angles_are_rejected_for_named_methods() {
        let mut input = settings();
        input.calculation.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });

        let error = validate(&input).expect_err("angles only belong to other");

        assert_eq!(
            error.code,
            super::super::error::SettingsErrorCode::InvalidCustomAngles
        );
    }

    #[test]
    fn accepts_custom_angles_for_the_custom_method() {
        let mut input = settings();
        input.calculation.method = CalculationMethod::Other;
        input.calculation.custom_angles = Some(CustomAngles {
            fajr: 20.0,
            isha: 18.0,
        });
        input.calculation.madhab = Madhab::Hanafi;

        validate(&input).expect("custom angles should be valid");
    }
}
