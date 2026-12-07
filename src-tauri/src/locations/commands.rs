//! Thin Tauri command wrappers for offline location lookup.

use chrono_tz::TZ_VARIANTS;

use super::error::LocationError;
use super::model::CitySearchResult;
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
}
