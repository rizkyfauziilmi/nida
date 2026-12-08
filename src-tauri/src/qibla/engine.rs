//! Pure qibla calculation: validation -> great-circle bearing.

use super::error::{QiblaError, QiblaErrorCode};
use super::model::{KAABA_LATITUDE, KAABA_LONGITUDE, QiblaRequest, QiblaResponse};

/// Calculate the bearing to the Kaaba for the requested coordinates.
///
/// This function is pure: it never reads the system clock and makes no network
/// calls.
pub fn calculate(request: QiblaRequest) -> Result<QiblaResponse, QiblaError> {
    validate_coordinates(request.latitude, request.longitude)?;

    Ok(QiblaResponse {
        bearing_degrees: bearing_degrees(request.latitude, request.longitude),
    })
}

fn validate_coordinates(latitude: f64, longitude: f64) -> Result<(), QiblaError> {
    if !latitude.is_finite() || !(-90.0..=90.0).contains(&latitude) {
        return Err(QiblaError::new(
            QiblaErrorCode::InvalidCoordinates,
            format!("latitude must be a finite number between -90 and 90, got {latitude}"),
        ));
    }

    if !longitude.is_finite() || !(-180.0..=180.0).contains(&longitude) {
        return Err(QiblaError::new(
            QiblaErrorCode::InvalidCoordinates,
            format!("longitude must be a finite number between -180 and 180, got {longitude}"),
        ));
    }

    Ok(())
}

/// Initial great-circle bearing from `(latitude, longitude)` to the Kaaba.
///
/// The result is normalized to `0..360`. Standing exactly at the Kaaba has no
/// direction, so the function returns `0.0` instead of `NaN`.
fn bearing_degrees(latitude: f64, longitude: f64) -> f64 {
    let lat = latitude.to_radians();
    let kaaba_lat = KAABA_LATITUDE.to_radians();
    let delta_longitude = (KAABA_LONGITUDE - longitude).to_radians();

    let y = delta_longitude.sin() * kaaba_lat.cos();
    let x = lat.cos() * kaaba_lat.sin() - lat.sin() * kaaba_lat.cos() * delta_longitude.cos();

    (y.atan2(x).to_degrees() % 360.0 + 360.0) % 360.0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn bearing(latitude: f64, longitude: f64) -> f64 {
        calculate(QiblaRequest {
            latitude,
            longitude,
        })
        .expect("coordinates should be valid")
        .bearing_degrees
    }

    #[test]
    fn matches_reference_bearings_for_known_cities() {
        for (name, latitude, longitude, expected) in [
            ("Jakarta", -6.21462, 106.84513, 295.154),
            ("London", 51.5074, -0.1278, 118.987),
            ("New York", 40.7128, -74.0060, 58.482),
            ("Sydney", -33.8688, 151.2093, 277.5),
            ("Cape Town", -33.9249, 18.4241, 23.353),
        ] {
            let actual = bearing(latitude, longitude);
            assert!(
                (actual - expected).abs() <= 0.2,
                "{name} expected {expected} degrees, got {actual}"
            );
        }
    }

    #[test]
    fn normalizes_the_result_to_zero_up_to_360_exclusive() {
        for (latitude, longitude) in [
            (-6.21462, 106.84513),
            (51.5074, -0.1278),
            (40.7128, -74.0060),
            (-33.8688, 151.2093),
            (0.0, 180.0),
            (0.0, -180.0),
            (90.0, 0.0),
            (-90.0, 0.0),
        ] {
            let value = bearing(latitude, longitude);
            assert!(
                (0.0..360.0).contains(&value),
                "bearing at {latitude},{longitude} must be normalized, got {value}"
            );
        }
    }

    #[test]
    fn standing_at_the_kaaba_returns_zero_without_nan() {
        let value = bearing(KAABA_LATITUDE, KAABA_LONGITUDE);

        assert!(value.is_finite());
        assert_eq!(value, 0.0);
    }

    #[test]
    fn rejects_invalid_coordinates() {
        for (latitude, longitude) in [
            (f64::NAN, 0.0),
            (f64::INFINITY, 0.0),
            (90.1, 0.0),
            (0.0, 180.1),
            (0.0, f64::NEG_INFINITY),
        ] {
            let error = calculate(QiblaRequest {
                latitude,
                longitude,
            })
            .expect_err("coordinates must be rejected");

            assert_eq!(error.code, QiblaErrorCode::InvalidCoordinates);
        }
    }

    #[test]
    fn request_and_response_use_the_frontend_contract() {
        let request: QiblaRequest =
            serde_json::from_str(r#"{"latitude":-6.21462,"longitude":106.84513}"#)
                .expect("frontend payload must deserialize");
        let response = calculate(request).expect("request should be valid");
        let value = serde_json::to_value(response).expect("response must serialize");
        let bearing = value["bearingDegrees"]
            .as_f64()
            .expect("bearingDegrees must be a number");

        assert!((bearing - 295.154).abs() <= 0.2);
    }
}
