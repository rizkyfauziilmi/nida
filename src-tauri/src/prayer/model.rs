//! Public domain types for the prayer-time engine.
//!
//! These types are the contract between the React frontend and the Rust
//! backend. They intentionally do not expose any [`mawaqit`] type so the
//! calculation engine can be replaced without changing the IPC schema.

use serde::{Deserialize, Serialize};

/// Calculation method preset.
///
/// [`CalculationMethod::MuslimWorldLeague`] is the default for Nida. Every
/// method supported by the underlying engine is selectable from the UI.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CalculationMethod {
    #[default]
    MuslimWorldLeague,
    Egyptian,
    Karachi,
    UmmAlQura,
    Dubai,
    MoonsightingCommittee,
    NorthAmerica,
    Kuwait,
    Qatar,
    Singapore,
    Tehran,
    Turkey,
    France,
    Algeria,
    /// Indonesian Ministry of Religious Affairs (Kemenag RI): Fajr 20°,
    /// Isha 18°, with a two-minute ihtiyati safety margin.
    Kemenag,
    /// Custom method. Requires [`CustomAngles`] on the request.
    Other,
}

impl From<CalculationMethod> for mawaqit::Method {
    fn from(method: CalculationMethod) -> Self {
        match method {
            CalculationMethod::MuslimWorldLeague => Self::MuslimWorldLeague,
            CalculationMethod::Egyptian => Self::Egyptian,
            CalculationMethod::Karachi => Self::Karachi,
            CalculationMethod::UmmAlQura => Self::UmmAlQura,
            CalculationMethod::Dubai => Self::Dubai,
            CalculationMethod::MoonsightingCommittee => Self::MoonsightingCommittee,
            CalculationMethod::NorthAmerica => Self::NorthAmerica,
            CalculationMethod::Kuwait => Self::Kuwait,
            CalculationMethod::Qatar => Self::Qatar,
            CalculationMethod::Singapore => Self::Singapore,
            CalculationMethod::Tehran => Self::Tehran,
            CalculationMethod::Turkey => Self::Turkey,
            CalculationMethod::France => Self::France,
            CalculationMethod::Algeria => Self::Algeria,
            // Kemenag is built from custom angles in `config`, not a named
            // upstream preset.
            CalculationMethod::Kemenag => Self::Other,
            CalculationMethod::Other => Self::Other,
        }
    }
}

/// One of the five daily prayers, plus sunrise as a scheduling marker.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Prayer {
    Fajr,
    Sunrise,
    Dhuhr,
    Asr,
    Maghrib,
    Isha,
}

impl Prayer {
    /// Every prayer returned in a schedule, in chronological order.
    pub const ALL: [Self; 6] = [
        Self::Fajr,
        Self::Sunrise,
        Self::Dhuhr,
        Self::Asr,
        Self::Maghrib,
        Self::Isha,
    ];

    /// Human-readable name for the tray and other non-IPC contexts.
    pub fn label(self) -> &'static str {
        match self {
            Self::Fajr => "Fajr",
            Self::Sunrise => "Sunrise",
            Self::Dhuhr => "Dhuhr",
            Self::Asr => "Asr",
            Self::Maghrib => "Maghrib",
            Self::Isha => "Isha",
        }
    }

    pub fn localized_label(self, language: crate::settings::Language) -> &'static str {
        match (language, self) {
            (crate::settings::Language::En, prayer) => prayer.label(),
            (crate::settings::Language::Id, Self::Fajr) => "Subuh",
            (crate::settings::Language::Id, Self::Sunrise) => "Terbit",
            (crate::settings::Language::Id, Self::Dhuhr) => "Dzuhur",
            (crate::settings::Language::Id, Self::Asr) => "Ashar",
            (crate::settings::Language::Id, Self::Maghrib) => "Maghrib",
            (crate::settings::Language::Id, Self::Isha) => "Isya",
        }
    }
}

impl From<Prayer> for mawaqit::Prayer {
    fn from(prayer: Prayer) -> Self {
        match prayer {
            Prayer::Fajr => Self::Fajr,
            Prayer::Sunrise => Self::Sunrise,
            Prayer::Dhuhr => Self::Dhuhr,
            Prayer::Asr => Self::Asr,
            Prayer::Maghrib => Self::Maghrib,
            Prayer::Isha => Self::Isha,
        }
    }
}

/// Asr juristic method.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Madhab {
    #[default]
    Shafi,
    Hanafi,
}

impl From<Madhab> for mawaqit::Madhab {
    fn from(madhab: Madhab) -> Self {
        match madhab {
            Madhab::Shafi => Self::Shafi,
            Madhab::Hanafi => Self::Hanafi,
        }
    }
}

/// Rule used to approximate Fajr and Isha when the sun never reaches the
/// required angle at high latitudes.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HighLatitudeRule {
    MiddleOfTheNight,
    SeventhOfTheNight,
    TwilightAngle,
    LocalRelativeEstimation,
    /// Resolve the rule automatically from the latitude (MWL 2009 zones).
    #[default]
    Recommended,
}

impl From<HighLatitudeRule> for mawaqit::HighLatitudeRule {
    fn from(rule: HighLatitudeRule) -> Self {
        match rule {
            HighLatitudeRule::MiddleOfTheNight => Self::MiddleOfTheNight,
            HighLatitudeRule::SeventhOfTheNight => Self::SeventhOfTheNight,
            HighLatitudeRule::TwilightAngle => Self::TwilightAngle,
            HighLatitudeRule::LocalRelativeEstimation => Self::LocalRelativeEstimation,
            HighLatitudeRule::Recommended => Self::Recommended,
        }
    }
}

/// Strategy for polar day and polar night, where sunrise or sunset does not
/// occur at all.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PolarEstimation {
    /// Walk toward the equator until a latitude with a normal day is found.
    #[default]
    NearestLatitude,
    /// Use a fixed 45° reference latitude in the same hemisphere.
    Reference45,
}

impl From<PolarEstimation> for mawaqit::PolarEstimation {
    fn from(estimation: PolarEstimation) -> Self {
        match estimation {
            PolarEstimation::NearestLatitude => Self::NearestLatitude,
            PolarEstimation::Reference45 => Self::Reference45,
        }
    }
}

/// Minute rounding applied to the computed times.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Rounding {
    Nearest,
    Up,
    None,
}

impl From<Rounding> for mawaqit::Rounding {
    fn from(rounding: Rounding) -> Self {
        match rounding {
            Rounding::Nearest => Self::Nearest,
            Rounding::Up => Self::Up,
            Rounding::None => Self::None,
        }
    }
}

/// Provenance of a single prayer time.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TimeStatus {
    /// The genuine solar event was used.
    Actual,
    /// The solar event does not occur and a high-latitude rule estimated it.
    Estimated,
    /// The solar event occurred but a rule or user adjustment displaced it.
    Alternative,
}

impl From<mawaqit::PrayerTimeStatus> for TimeStatus {
    fn from(status: mawaqit::PrayerTimeStatus) -> Self {
        match status {
            mawaqit::PrayerTimeStatus::Actual => Self::Actual,
            mawaqit::PrayerTimeStatus::Estimated => Self::Estimated,
            mawaqit::PrayerTimeStatus::Alternative => Self::Alternative,
            // `PrayerTimeStatus` is `#[non_exhaustive]`. Treat a future
            // variant as an exact time rather than blocking the UI.
            _ => Self::Actual,
        }
    }
}

/// Per-prayer minute adjustments. Positive values move a time later.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Adjustments {
    pub fajr: i64,
    pub sunrise: i64,
    pub dhuhr: i64,
    pub asr: i64,
    pub maghrib: i64,
    pub isha: i64,
}

/// Fajr and Isha twilight angles for [`CalculationMethod::Other`].
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomAngles {
    pub fajr: f64,
    pub isha: f64,
}

/// A single computed prayer time.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrayerTime {
    pub prayer: Prayer,
    /// RFC 3339 timestamp in the requested IANA timezone.
    pub local: String,
    /// RFC 3339 timestamp in UTC.
    pub utc: String,
    /// Canonical instant for countdowns and notifications.
    pub epoch_ms: i64,
    pub status: TimeStatus,
}

/// Result of a prayer-time calculation.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrayerTimesResponse {
    /// Civil date in the requested timezone, `YYYY-MM-DD`.
    pub date: String,
    pub timezone: String,
    pub method: CalculationMethod,
    pub madhab: Madhab,
    pub times: Vec<PrayerTime>,
    /// Warnings, for example when polar estimation moved the reference
    /// latitude.
    pub notes: Vec<String>,
    /// Latitude actually used by the solar calculations when it differs from
    /// the requested latitude.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reference_latitude: Option<f64>,
}
