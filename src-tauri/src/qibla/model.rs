//! Public domain types for the qibla direction.

use serde::{Deserialize, Serialize};

/// Latitude of the Kaaba in Makkah.
pub const KAABA_LATITUDE: f64 = 21.4225;

/// Longitude of the Kaaba in Makkah.
pub const KAABA_LONGITUDE: f64 = 39.8262;

/// Input accepted by `get_qibla_direction`.
#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QiblaRequest {
    pub latitude: f64,
    pub longitude: f64,
}

/// Result of a qibla calculation.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QiblaResponse {
    /// Great-circle initial bearing from true north, in `0..360` degrees.
    pub bearing_degrees: f64,
}
