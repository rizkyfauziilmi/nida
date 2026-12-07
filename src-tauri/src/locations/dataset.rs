//! Parsing of the bundled GeoNames subset.

use std::sync::OnceLock;

use super::error::LocationError;
use super::model::City;

const RAW: &str = include_str!("../../data/cities.tsv");
const EXPECTED_COLUMNS: usize = 11;

static CITIES: OnceLock<Result<Vec<City>, String>> = OnceLock::new();

/// Return the parsed city list, parsing it on first use.
pub fn cities() -> Result<&'static [City], LocationError> {
    match CITIES.get_or_init(|| parse(RAW)) {
        Ok(cities) => Ok(cities),
        Err(message) => Err(LocationError::dataset(message.clone())),
    }
}

fn parse(raw: &str) -> Result<Vec<City>, String> {
    let mut lines = raw.lines();
    let header = lines
        .next()
        .ok_or_else(|| "city dataset is empty".to_string())?;

    if header.split('\t').count() != EXPECTED_COLUMNS {
        return Err(format!(
            "city dataset header has {} columns, expected {EXPECTED_COLUMNS}",
            header.split('\t').count()
        ));
    }

    let mut cities = Vec::new();

    for (index, line) in lines.enumerate() {
        if line.trim().is_empty() {
            continue;
        }

        let line_number = index + 2;
        let columns: Vec<&str> = line.split('\t').collect();

        if columns.len() != EXPECTED_COLUMNS {
            return Err(format!(
                "city dataset line {line_number} has {} columns, expected {EXPECTED_COLUMNS}",
                columns.len()
            ));
        }

        let id = columns[0].parse::<u32>().map_err(|_| {
            format!(
                "city dataset line {line_number} has an invalid id: {:?}",
                columns[0]
            )
        })?;
        let latitude = columns[6].parse::<f64>().map_err(|_| {
            format!(
                "city dataset line {line_number} has an invalid latitude: {:?}",
                columns[6]
            )
        })?;
        let longitude = columns[7].parse::<f64>().map_err(|_| {
            format!(
                "city dataset line {line_number} has an invalid longitude: {:?}",
                columns[7]
            )
        })?;
        let population = columns[9].parse::<u64>().map_err(|_| {
            format!(
                "city dataset line {line_number} has an invalid population: {:?}",
                columns[9]
            )
        })?;

        if columns[8].trim().is_empty() {
            return Err(format!(
                "city dataset line {line_number} has an empty timezone"
            ));
        }

        cities.push(City {
            id,
            name: columns[1].to_string(),
            asciiname: columns[2].to_string(),
            country_code: columns[3].to_string(),
            country_name: columns[4].to_string(),
            admin1: columns[5].to_string(),
            latitude,
            longitude,
            timezone: columns[8].to_string(),
            population,
            capital: columns[10] == "1",
        });
    }

    if cities.is_empty() {
        return Err("city dataset has no rows".to_string());
    }

    Ok(cities)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_the_bundled_dataset() {
        let cities = cities().expect("bundled dataset should parse");

        assert!(cities.len() > 1_000);
        assert!(cities.iter().any(|city| city.name == "Jakarta"));
        assert!(
            cities.iter().all(|city| city.country_code != "IL"),
            "excluded country must not be bundled"
        );
        assert!(cities.iter().all(|city| !city.timezone.is_empty()));
        assert!(cities.iter().all(|city| city.latitude.abs() <= 90.0));
        assert!(cities.iter().all(|city| city.longitude.abs() <= 180.0));
    }

    #[test]
    fn rejects_a_header_with_the_wrong_shape() {
        let error = parse("id\tname\n").expect_err("header must have 11 columns");

        assert!(error.contains("header"));
    }

    #[test]
    fn rejects_malformed_rows() {
        let header = "geonameid\tname\tasciiname\tcountry_code\tcountry_name\tadmin1\tlatitude\tlongitude\ttimezone\tpopulation\tcapital\n";

        for row in [
            "1\tCity\tCity\tID\tIndonesia\t\t-6.2\t106.8\tAsia/Jakarta\tabc\t0",
            "1\tCity\tCity\tID\tIndonesia\t\t-6.2\t106.8\t\t1000\t0",
            "1\tCity\tCity\tID\tIndonesia\t\tnot-a-number\t106.8\tAsia/Jakarta\t1000\t0",
        ] {
            let error = parse(&format!("{header}{row}\n")).expect_err("row must be rejected");
            assert!(error.contains("line 2"), "unexpected error: {error}");
        }
    }

    #[test]
    fn parses_a_valid_row() {
        let header = "geonameid\tname\tasciiname\tcountry_code\tcountry_name\tadmin1\tlatitude\tlongitude\ttimezone\tpopulation\tcapital\n";
        let row = "1642911\tJakarta\tJakarta\tID\tIndonesia\tJakarta\t-6.21462\t106.84513\tAsia/Jakarta\t8540121\t1\n";

        let cities = parse(&format!("{header}{row}")).expect("row should parse");

        assert_eq!(cities.len(), 1);
        assert_eq!(cities[0].id, 1_642_911);
        assert_eq!(cities[0].name, "Jakarta");
        assert!(cities[0].capital);
        assert_eq!(cities[0].timezone, "Asia/Jakarta");
    }
}
