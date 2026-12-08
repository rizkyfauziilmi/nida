//! Ranked, in-memory city search.

use super::dataset;
use super::error::LocationError;
use super::model::{City, CitySearchResult, NearbyCity};

/// Search the bundled city list.
///
/// The caller is responsible for clamping `limit`.
pub fn search(query: &str, limit: usize) -> Result<CitySearchResult, LocationError> {
    let cities = dataset::cities()?;

    Ok(rank(cities, query, limit))
}

/// The bundled city closest to a coordinate, by great-circle distance.
///
/// Ties prefer capitals, then the larger population, so the result is stable.
pub fn nearest(latitude: f64, longitude: f64) -> Result<NearbyCity, LocationError> {
    let cities = dataset::cities()?;
    let city = nearest_from(cities, latitude, longitude)
        .cloned()
        .ok_or_else(|| LocationError::dataset("city dataset has no rows"))?;
    let distance_km = distance_km(latitude, longitude, city.latitude, city.longitude);

    Ok(NearbyCity { city, distance_km })
}

fn nearest_from(cities: &[City], latitude: f64, longitude: f64) -> Option<&City> {
    cities.iter().min_by(|left, right| {
        distance_km(latitude, longitude, left.latitude, left.longitude)
            .total_cmp(&distance_km(
                latitude,
                longitude,
                right.latitude,
                right.longitude,
            ))
            .then_with(|| right.capital.cmp(&left.capital))
            .then_with(|| right.population.cmp(&left.population))
            .then_with(|| left.name.cmp(&right.name))
            .then_with(|| left.id.cmp(&right.id))
    })
}

/// Haversine distance in kilometres. Periodic in longitude, so the
/// antimeridian needs no special case.
fn distance_km(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    const EARTH_RADIUS_KM: f64 = 6_371.0;

    let phi1 = lat1.to_radians();
    let phi2 = lat2.to_radians();
    let delta_phi = (lat2 - lat1).to_radians();
    let delta_lambda = (lon2 - lon1).to_radians();

    let a = (delta_phi / 2.0).sin().powi(2)
        + phi1.cos() * phi2.cos() * (delta_lambda / 2.0).sin().powi(2);

    2.0 * EARTH_RADIUS_KM * a.clamp(0.0, 1.0).sqrt().asin()
}

fn rank(cities: &[City], query: &str, limit: usize) -> CitySearchResult {
    let needle = normalize(query);
    let terms = needle
        .split(|character: char| !character.is_alphanumeric())
        .filter(|term| !term.is_empty())
        .collect::<Vec<_>>();
    let mut matches: Vec<(u8, &City)> = cities
        .iter()
        .filter_map(|city| score(city, &needle, &terms).map(|score| (score, city)))
        .collect();

    matches.sort_by(|(left_score, left), (right_score, right)| {
        left_score
            .cmp(right_score)
            .then_with(|| right.capital.cmp(&left.capital))
            .then_with(|| right.population.cmp(&left.population))
            .then_with(|| left.name.cmp(&right.name))
    });

    let total = matches.len();
    let cities = matches
        .into_iter()
        .take(limit)
        .map(|(_, city)| city.clone())
        .collect();

    CitySearchResult { cities, total }
}

fn normalize(value: &str) -> String {
    value
        .trim()
        .to_lowercase()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn score(city: &City, needle: &str, terms: &[&str]) -> Option<u8> {
    if needle.is_empty() {
        return Some(0);
    }

    let name = city.name.to_lowercase();
    let ascii = city.asciiname.to_lowercase();

    if name == needle || ascii == needle {
        return Some(0);
    }

    if name.starts_with(needle) || ascii.starts_with(needle) {
        return Some(1);
    }

    if starts_a_word(&name, needle) || starts_a_word(&ascii, needle) {
        return Some(2);
    }

    if name.contains(needle) || ascii.contains(needle) {
        return Some(3);
    }

    let admin1 = city.admin1.to_lowercase();
    let country = city.country_name.to_lowercase();

    if admin1.starts_with(needle) || country.starts_with(needle) {
        return Some(4);
    }

    if admin1.contains(needle) || country.contains(needle) {
        return Some(5);
    }

    if terms.len() > 1
        && terms.iter().all(|term| {
            starts_a_word(&name, term)
                || starts_a_word(&ascii, term)
                || starts_a_word(&admin1, term)
                || starts_a_word(&country, term)
        })
    {
        return Some(3);
    }

    None
}

fn starts_a_word(value: &str, needle: &str) -> bool {
    value
        .split(|character: char| !character.is_alphanumeric())
        .any(|word| word.starts_with(needle))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn city(id: u32, name: &str, country: &str, admin1: &str, population: u64) -> City {
        City {
            id,
            name: name.to_string(),
            asciiname: name.to_string(),
            country_code: "ID".to_string(),
            country_name: country.to_string(),
            admin1: admin1.to_string(),
            latitude: 0.0,
            longitude: 0.0,
            timezone: "Asia/Jakarta".to_string(),
            population,
            capital: false,
        }
    }

    fn sample() -> Vec<City> {
        vec![
            city(1, "Jakarta", "Indonesia", "Jakarta", 8_540_121),
            city(2, "Surabaya", "Indonesia", "East Java", 3_018_022),
            city(3, "Bandung", "Indonesia", "West Java", 2_528_163),
            city(4, "New York City", "United States", "New York", 8_804_190),
            city(5, "York", "United Kingdom", "England", 156_000),
        ]
    }

    #[test]
    fn exact_matches_rank_first() {
        let results = rank(&sample(), "york", 10).cities;

        assert_eq!(results[0].name, "York");
    }

    #[test]
    fn word_prefixes_match_before_substrings() {
        let results = rank(&sample(), "java", 10).cities;

        assert_eq!(results.len(), 2);
        assert!(results.iter().all(|city| city.admin1.contains("Java")));
    }

    #[test]
    fn country_matches_are_included() {
        let result = rank(&sample(), "indonesia", 10);

        assert_eq!(result.cities.len(), 3);
        assert_eq!(result.total, 3);
    }

    #[test]
    fn selected_city_label_matches_name_and_country_terms() {
        let result = rank(&sample(), "Jakarta, Indonesia", 10);

        assert_eq!(result.total, 1);
        assert_eq!(result.cities[0].name, "Jakarta");
    }

    #[test]
    fn empty_query_returns_populous_cities_first() {
        let results = rank(&sample(), "   ", 2).cities;

        assert_eq!(results[0].name, "New York City");
        assert_eq!(results[1].name, "Jakarta");
    }

    #[test]
    fn search_uses_the_bundled_dataset() {
        let result = search("jakarta", 5).expect("search should work");

        assert_eq!(result.cities[0].name, "Jakarta");
        assert_eq!(result.cities[0].timezone, "Asia/Jakarta");
    }

    #[test]
    fn limit_is_respected_but_total_counts_every_match() {
        let result = rank(&sample(), "", 3);

        assert_eq!(result.cities.len(), 3);
        assert_eq!(result.total, sample().len());
    }

    #[test]
    fn excluded_countries_are_not_searchable() {
        let result = search("jerusalem", 5).expect("search should work");

        assert!(
            result.cities.iter().all(|city| city.country_code != "IL"),
            "excluded country leaked into search results"
        );
    }

    fn city_at(id: u32, name: &str, latitude: f64, longitude: f64) -> City {
        City {
            latitude,
            longitude,
            ..city(id, name, "Indonesia", "", 0)
        }
    }

    #[test]
    fn nearest_uses_the_bundled_dataset() {
        let nearby = nearest(-6.2, 106.8).expect("nearest city should work");

        assert_eq!(nearby.city.name, "Jakarta");
        assert_eq!(nearby.city.timezone, "Asia/Jakarta");
        assert!(nearby.distance_km > 0.0);
        assert!(nearby.distance_km < 10.0);
    }

    #[test]
    fn nearest_prefers_capitals_on_equal_distance() {
        let mut capital = city_at(1, "Capital", 0.0, 0.0);
        capital.capital = true;
        capital.population = 10;
        let bigger = city_at(2, "Bigger", 0.0, 0.0);

        let cities = [bigger, capital];
        let city = nearest_from(&cities, 0.0, 0.0).expect("a city");

        assert_eq!(city.name, "Capital");
    }

    #[test]
    fn nearest_handles_the_antimeridian() {
        let cities = vec![
            city_at(1, "East", 0.0, 179.0),
            city_at(2, "West", 0.0, -179.0),
        ];

        assert_eq!(
            nearest_from(&cities, 0.0, 178.5).expect("a city").name,
            "East"
        );
        assert_eq!(
            nearest_from(&cities, 0.0, -178.5).expect("a city").name,
            "West"
        );
    }

    #[test]
    fn distance_is_zero_for_the_same_point() {
        assert!(distance_km(-6.2, 106.8, -6.2, 106.8) < f64::EPSILON);
    }
}
