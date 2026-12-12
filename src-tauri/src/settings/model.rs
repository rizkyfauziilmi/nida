//! Persisted application settings.
//!
//! These types are the IPC contract for `get_settings` and `save_settings`.
//! They deliberately reuse the prayer-time enums so a stored setting can never
//! drift from the calculation engine.

use serde::{Deserialize, Serialize};

use crate::prayer::{
    Adjustments, CalculationMethod, CustomAngles, HighLatitudeRule, Madhab, PolarEstimation,
    Prayer, Rounding,
};

/// Everything Nida needs to start without asking the user again.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    #[serde(default)]
    pub language: Language,
    pub location: LocationSelection,
    pub calculation: CalculationPreferences,
    #[serde(default)]
    pub notifications: NotificationPreferences,
    #[serde(default)]
    pub adhan: AdhanPreferences,
    #[serde(default)]
    pub desktop: DesktopPreferences,
}

/// Language used by the desktop UI, tray, and native notifications.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    #[default]
    En,
    Id,
}

/// Desktop startup and window-close preferences.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopPreferences {
    pub start_hidden: bool,
    pub close_behavior: WindowCloseBehavior,
}

impl Default for DesktopPreferences {
    fn default() -> Self {
        Self {
            start_hidden: true,
            close_behavior: WindowCloseBehavior::MinimizeToTray,
        }
    }
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum WindowCloseBehavior {
    #[default]
    MinimizeToTray,
    QuitApplication,
}

/// Native prayer notification preferences.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationPreferences {
    pub enabled: bool,
    pub pre_reminder_enabled: bool,
    pub pre_reminder_minutes: u8,
    /// Notify before the current prayer's window closes.
    #[serde(default)]
    pub end_reminder_enabled: bool,
    #[serde(default = "default_end_reminder_minutes")]
    pub end_reminder_minutes: u8,
}

fn default_end_reminder_minutes() -> u8 {
    10
}

impl Default for NotificationPreferences {
    fn default() -> Self {
        Self {
            enabled: true,
            pre_reminder_enabled: true,
            pre_reminder_minutes: 10,
            end_reminder_enabled: false,
            end_reminder_minutes: 10,
        }
    }
}

/// Local Adhan playback preferences. Audio never follows notification state.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdhanPreferences {
    pub enabled: bool,
    /// Fade the scheduled Adhan and the preview in from silence.
    #[serde(default = "default_true")]
    pub fade_in: bool,
    /// Pause other players while the scheduled Adhan plays.
    #[serde(default)]
    pub pause_media: bool,
    /// File name of the imported recording inside the app's `adhan` directory.
    /// `None` plays the bundled recording.
    #[serde(default)]
    pub custom_sound: Option<String>,
    pub volume: u8,
    pub muted_prayers: Vec<Prayer>,
}

fn default_true() -> bool {
    true
}

impl Default for AdhanPreferences {
    fn default() -> Self {
        Self {
            enabled: false,
            fade_in: true,
            pause_media: false,
            custom_sound: None,
            volume: 70,
            muted_prayers: Vec::new(),
        }
    }
}

/// The location the user chose, plus a display label.
///
/// The full city record is not stored: the label and coordinates are enough to
/// render the UI and calculate prayer times if the bundled dataset changes.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocationSelection {
    /// GeoNames id when the location came from city search.
    #[serde(default)]
    pub city_id: Option<u32>,
    /// Human-readable label, for example "Jakarta, Indonesia".
    pub label: String,
    pub latitude: f64,
    pub longitude: f64,
    /// IANA timezone identifier, for example "Asia/Jakarta".
    pub timezone: String,
}

/// Calculation choices shared by onboarding, settings, and the engine.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct CalculationPreferences {
    pub method: CalculationMethod,
    pub madhab: Madhab,
    pub high_latitude_rule: HighLatitudeRule,
    pub polar_estimation: PolarEstimation,
    pub adjustments_minutes: Adjustments,
    pub rounding: Option<Rounding>,
    pub custom_angles: Option<CustomAngles>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deserializes_the_frontend_camel_case_shape() {
        let settings: AppSettings = serde_json::from_str(
            r#"{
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
                    "adjustmentsMinutes": { "fajr": -2 },
                    "rounding": "nearest",
                    "customAngles": { "fajr": 20.0, "isha": 18.0 }
                }
            }"#,
        )
        .expect("frontend payload must deserialize");

        assert_eq!(settings.location.city_id, Some(1_642_911));
        assert_eq!(
            settings.calculation.method,
            CalculationMethod::MuslimWorldLeague
        );
        assert_eq!(settings.calculation.madhab, Madhab::Shafi);
        assert_eq!(settings.calculation.adjustments_minutes.fajr, -2);
        assert_eq!(
            settings.calculation.custom_angles,
            Some(CustomAngles {
                fajr: 20.0,
                isha: 18.0
            })
        );
        assert_eq!(settings.notifications, NotificationPreferences::default());
        assert_eq!(settings.adhan, AdhanPreferences::default());
        assert_eq!(settings.desktop, DesktopPreferences::default());
        assert_eq!(settings.language, Language::En);
    }

    #[test]
    fn older_notification_settings_without_end_reminder_still_load() {
        let preferences: NotificationPreferences = serde_json::from_str(
            r#"{"enabled": true, "preReminderEnabled": true, "preReminderMinutes": 10}"#,
        )
        .expect("older notification settings must deserialize");

        assert!(!preferences.end_reminder_enabled);
        assert_eq!(preferences.end_reminder_minutes, 10);
    }

    #[test]
    fn adhan_defaults_keep_media_pause_off() {
        assert!(!AdhanPreferences::default().pause_media);
        assert!(AdhanPreferences::default().fade_in);
    }

    #[test]
    fn older_adhan_settings_without_media_pause_still_load() {
        let preferences: AdhanPreferences =
            serde_json::from_str(r#"{"enabled": true, "volume": 70, "mutedPrayers": []}"#)
                .expect("older Adhan settings must deserialize");

        assert!(!preferences.pause_media);
        assert!(preferences.fade_in);
    }

    #[test]
    fn calculation_preferences_default_to_nida_values() {
        let preferences = CalculationPreferences::default();

        assert_eq!(preferences.method, CalculationMethod::MuslimWorldLeague);
        assert_eq!(preferences.madhab, Madhab::Shafi);
        assert_eq!(
            preferences.high_latitude_rule,
            HighLatitudeRule::Recommended
        );
        assert_eq!(
            preferences.polar_estimation,
            PolarEstimation::NearestLatitude
        );
        assert_eq!(preferences.adjustments_minutes, Adjustments::default());
    }
}
