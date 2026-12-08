//! Thin Tauri command wrappers for offline location lookup.

use chrono_tz::TZ_VARIANTS;

use super::error::LocationError;
use super::model::{CitySearchResult, NearbyCity};
use super::search;

const MAX_LIMIT: u32 = 50;

/// Search the bundled city list. An empty query returns popular cities.
///
/// Omitting `limit` returns every match. An explicit limit is clamped to
/// `1..=MAX_LIMIT`.
#[tauri::command]
pub fn search_cities(query: String, limit: Option<u32>) -> Result<CitySearchResult, LocationError> {
    let limit = limit.map_or(usize::MAX, |limit| limit.clamp(1, MAX_LIMIT) as usize);

    search::search(&query, limit)
}

/// The bundled city closest to a device coordinate, with its distance.
#[tauri::command]
pub fn nearest_city(latitude: f64, longitude: f64) -> Result<NearbyCity, LocationError> {
    if !latitude.is_finite() || !(-90.0..=90.0).contains(&latitude) {
        return Err(LocationError::invalid_coordinates(
            "Latitude must be between -90 and 90.",
        ));
    }

    if !longitude.is_finite() || !(-180.0..=180.0).contains(&longitude) {
        return Err(LocationError::invalid_coordinates(
            "Longitude must be between -180 and 180.",
        ));
    }

    search::nearest(latitude, longitude)
}

/// Every IANA timezone name known to the bundled timezone database.
#[tauri::command]
pub fn list_timezones() -> Vec<String> {
    let mut timezones: Vec<String> = TZ_VARIANTS
        .iter()
        .map(|timezone| timezone.name().to_string())
        .collect();

    timezones.sort_unstable();
    timezones.dedup();

    timezones
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn omitted_limit_returns_every_match() {
        let result = search_cities(String::new(), None).expect("search should work");

        assert_eq!(result.cities.len(), result.total);
        assert!(result.total > MAX_LIMIT as usize);
    }

    #[test]
    fn explicit_limit_is_clamped() {
        let result = search_cities(String::new(), Some(5)).expect("search should work");

        assert_eq!(result.cities.len(), 5);
        assert!(result.total > 5);
    }

    #[test]
    fn lists_unique_sorted_timezones() {
        let timezones = list_timezones();

        assert!(timezones.contains(&"Asia/Jakarta".to_string()));
        assert!(timezones.windows(2).all(|pair| pair[0] < pair[1]));
    }

    #[test]
    fn nearest_city_returns_the_closest_bundled_city() {
        let nearby = nearest_city(-6.2, 106.8).expect("nearest city should work");

        assert_eq!(nearby.city.name, "Jakarta");
        assert_eq!(nearby.city.timezone, "Asia/Jakarta");
        assert!(nearby.distance_km > 0.0);
    }

    #[test]
    fn nearest_city_rejects_invalid_coordinates() {
        for (latitude, longitude) in [(91.0, 0.0), (0.0, 181.0), (f64::NAN, 0.0)] {
            let error =
                nearest_city(latitude, longitude).expect_err("coordinates must be rejected");

            assert_eq!(
                error.code,
                crate::locations::LocationErrorCode::InvalidCoordinates
            );
        }
    }
}
