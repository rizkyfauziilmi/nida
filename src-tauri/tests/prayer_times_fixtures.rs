//! Golden fixtures for the prayer-time engine.

use chrono::{DateTime, FixedOffset, Timelike};

use nida_lib::prayer::{
    Adjustments, CalculationMethod, HighLatitudeRule, Madhab, PolarEstimation, Prayer,
    PrayerTimesRequest, PrayerTimesResponse, calculate,
};

const FIXTURES: &str = include_str!("fixtures/prayer-times.csv");

struct Fixture {
    name: String,
    request: PrayerTimesRequest,
    expected: [(Prayer, u32); 6],
}

#[test]
fn golden_fixtures_match_within_one_minute() {
    for fixture in parse_fixtures() {
        let response = calculate(fixture.request)
            .unwrap_or_else(|error| panic!("{} failed: {}", fixture.name, error.message));

        for (prayer, expected_minutes) in fixture.expected {
            let actual = minutes_since_midnight(&response, prayer);
            assert!(
                actual.abs_diff(expected_minutes) <= 1,
                "{}: {prayer:?} expected {expected_minutes} minutes after midnight, got {actual}",
                fixture.name
            );
        }
    }
}

fn parse_fixtures() -> Vec<Fixture> {
    FIXTURES
        .lines()
        .filter(|line| !line.trim().is_empty() && !line.trim_start().starts_with('#'))
        .map(parse_line)
        .collect()
}

fn parse_line(line: &str) -> Fixture {
    let columns: Vec<&str> = line.split(',').map(str::trim).collect();
    assert_eq!(columns.len(), 19, "unexpected fixture row: {line}");

    let latitude = columns[2].parse().expect("valid latitude");
    let longitude = columns[3].parse().expect("valid longitude");

    Fixture {
        name: columns[0].to_string(),
        request: PrayerTimesRequest {
            date: columns[1].to_string(),
            latitude,
            longitude,
            timezone: columns[4].to_string(),
            method: parse_method(columns[5]),
            madhab: parse_madhab(columns[6]),
            high_latitude_rule: HighLatitudeRule::Recommended,
            polar_estimation: PolarEstimation::NearestLatitude,
            rounding: None,
            adjustments_minutes: Adjustments {
                fajr: columns[7].parse().expect("valid fajr adjustment"),
                sunrise: columns[8].parse().expect("valid sunrise adjustment"),
                dhuhr: columns[9].parse().expect("valid dhuhr adjustment"),
                asr: columns[10].parse().expect("valid asr adjustment"),
                maghrib: columns[11].parse().expect("valid maghrib adjustment"),
                isha: columns[12].parse().expect("valid isha adjustment"),
            },
            custom_angles: None,
        },
        expected: [
            (Prayer::Fajr, parse_clock(columns[13])),
            (Prayer::Sunrise, parse_clock(columns[14])),
            (Prayer::Dhuhr, parse_clock(columns[15])),
            (Prayer::Asr, parse_clock(columns[16])),
            (Prayer::Maghrib, parse_clock(columns[17])),
            (Prayer::Isha, parse_clock(columns[18])),
        ],
    }
}

fn parse_method(value: &str) -> CalculationMethod {
    match value {
        "muslimWorldLeague" => CalculationMethod::MuslimWorldLeague,
        "egyptian" => CalculationMethod::Egyptian,
        "karachi" => CalculationMethod::Karachi,
        "ummAlQura" => CalculationMethod::UmmAlQura,
        "dubai" => CalculationMethod::Dubai,
        "moonsightingCommittee" => CalculationMethod::MoonsightingCommittee,
        "northAmerica" => CalculationMethod::NorthAmerica,
        "kuwait" => CalculationMethod::Kuwait,
        "qatar" => CalculationMethod::Qatar,
        "singapore" => CalculationMethod::Singapore,
        "tehran" => CalculationMethod::Tehran,
        "turkey" => CalculationMethod::Turkey,
        "france" => CalculationMethod::France,
        "algeria" => CalculationMethod::Algeria,
        other => panic!("unknown method in fixture: {other}"),
    }
}

fn parse_madhab(value: &str) -> Madhab {
    match value {
        "shafi" => Madhab::Shafi,
        "hanafi" => Madhab::Hanafi,
        other => panic!("unknown madhab in fixture: {other}"),
    }
}

fn parse_clock(value: &str) -> u32 {
    let (hours, minutes) = value.split_once(':').expect("HH:MM clock");
    let hours: u32 = hours.parse().expect("valid hour");
    let minutes: u32 = minutes.parse().expect("valid minute");

    assert!(hours < 24 && minutes < 60, "invalid clock: {value}");

    hours * 60 + minutes
}

fn minutes_since_midnight(response: &PrayerTimesResponse, prayer: Prayer) -> u32 {
    let time = response
        .times
        .iter()
        .find(|time| time.prayer == prayer)
        .expect("prayer must be present");

    let local: DateTime<FixedOffset> =
        DateTime::parse_from_rfc3339(&time.local).expect("local time must be RFC 3339");

    local.hour() * 60 + local.minute()
}
