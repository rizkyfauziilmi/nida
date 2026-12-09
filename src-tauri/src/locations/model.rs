//! Public city type returned to the frontend.

use serde::Serialize;

/// A city from the bundled GeoNames subset.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct City {
    /// GeoNames numeric identifier.
    pub id: u32,
    pub name: String,
    /// ASCII spelling used for accent-insensitive matching and display.
    pub asciiname: String,
    pub country_code: String,
    pub country_name: String,
    /// First-level administrative division, when known.
    pub admin1: String,
    pub latitude: f64,
    pub longitude: f64,
    /// IANA timezone identifier from GeoNames.
    pub timezone: String,
    pub population: u64,
    /// Whether GeoNames lists this city as a national capital.
    pub capital: bool,
}

/// Ranked search result plus the full number of matches.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CitySearchResult {
    /// At most the requested number of matches, best first.
    pub cities: Vec<City>,
    /// Total matches before the limit was applied.
    pub total: usize,
}

/// The nearest bundled city and how far it is from the requested point.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NearbyCity {
    pub city: City,
    /// Great-circle distance from the requested coordinate, in kilometres.
    pub distance_km: f64,
}
