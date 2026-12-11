//! Pure display model for the tray menu.
//!
//! The menu shows today's five prayers and the countdown to the next one. The
//! calculation stays in [`crate::prayer`]; this module only turns a response
//! into text that a menu item can render.

use crate::prayer::{Prayer, PrayerTimesResponse};

/// Prayers shown in the tray. Sunrise is a scheduling marker, not a prayer.
pub const TRAY_PRAYERS: [Prayer; 5] = [
    Prayer::Fajr,
    Prayer::Dhuhr,
    Prayer::Asr,
    Prayer::Maghrib,
    Prayer::Isha,
];

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TraySchedule {
    /// Menu headline, for example `Next: Dhuhr in 1h 20m`.
    pub headline: String,
    /// One row per prayer in [`TRAY_PRAYERS`], for example `Fajr · 04:32`.
    pub rows: Vec<String>,
}

impl TraySchedule {
    pub fn unavailable(message: impl Into<String>) -> Self {
        Self {
            headline: message.into(),
            rows: TRAY_PRAYERS
                .iter()
                .map(|prayer| format!("{} · --:--", prayer.label()))
                .collect(),
        }
    }
}

pub fn build(
    today: &PrayerTimesResponse,
    tomorrow: Option<&PrayerTimesResponse>,
    now_ms: i64,
) -> TraySchedule {
    let rows = TRAY_PRAYERS
        .iter()
        .map(|prayer| {
            let time = today.times.iter().find(|time| time.prayer == *prayer);
            match time {
                Some(time) => format!("{} · {}", prayer.label(), clock(&time.local)),
                None => format!("{} · --:--", prayer.label()),
            }
        })
        .collect();

    let next = today
        .times
        .iter()
        .chain(tomorrow.into_iter().flat_map(|day| day.times.iter()))
        .filter(|time| time.prayer != Prayer::Sunrise)
        .find(|time| time.epoch_ms > now_ms);

    let headline = match next {
        Some(time) => format!(
            "Next: {} in {}",
            time.prayer.label(),
            describe_countdown(time.epoch_ms, now_ms)
        ),
        None => "Next prayer unavailable".to_string(),
    };

    TraySchedule { headline, rows }
}

/// A calm, coarse countdown: `1h 20m`, `9m`, or `less than a minute`.
fn describe_countdown(target_ms: i64, now_ms: i64) -> String {
    let remaining = target_ms - now_ms;

    if remaining <= 0 {
        return "now".to_string();
    }

    if remaining < 60_000 {
        return "less than a minute".to_string();
    }

    let total_minutes = (remaining + 59_999) / 60_000;
    let hours = total_minutes / 60;
    let minutes = total_minutes % 60;

    match (hours, minutes) {
        (0, minutes) => format!("{minutes}m"),
        (hours, 0) => format!("{hours}h"),
        (hours, minutes) => format!("{hours}h {minutes}m"),
    }
}

/// The engine already emits a timezone-aware clock time; parse it instead of
/// re-deriving the zone, and tolerate a malformed value without panicking.
pub(super) fn clock(local: &str) -> String {
    chrono::DateTime::parse_from_rfc3339(local)
        .map(|time| time.format("%H:%M").to_string())
        .unwrap_or_else(|_| "--:--".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::prayer::{CalculationMethod, Madhab, PrayerTime, TimeStatus};

    fn time(prayer: Prayer, local: &str, epoch_ms: i64) -> PrayerTime {
        PrayerTime {
            prayer,
            local: local.to_string(),
            utc: "2026-12-07T00:00:00Z".to_string(),
            epoch_ms,
            status: TimeStatus::Actual,
        }
    }

    fn response(date: &str, times: Vec<PrayerTime>) -> PrayerTimesResponse {
        PrayerTimesResponse {
            date: date.to_string(),
            timezone: "Asia/Jakarta".to_string(),
            method: CalculationMethod::MuslimWorldLeague,
            madhab: Madhab::Shafi,
            times,
            notes: Vec::new(),
            reference_latitude: None,
        }
    }

    fn today() -> PrayerTimesResponse {
        response(
            "2026-12-07",
            vec![
                time(Prayer::Fajr, "2026-12-07T04:32:00+07:00", 1_000),
                time(Prayer::Sunrise, "2026-12-07T05:48:00+07:00", 2_000),
                time(Prayer::Dhuhr, "2026-12-07T11:55:00+07:00", 601_000),
                time(Prayer::Asr, "2026-12-07T15:18:00+07:00", 701_000),
                time(Prayer::Maghrib, "2026-12-07T17:58:00+07:00", 801_000),
                time(Prayer::Isha, "2026-12-07T19:12:00+07:00", 901_000),
            ],
        )
    }

    fn tomorrow() -> PrayerTimesResponse {
        response(
            "2026-12-08",
            vec![
                time(Prayer::Fajr, "2026-12-08T04:33:00+07:00", 1_100_000),
                time(Prayer::Sunrise, "2026-12-08T05:48:00+07:00", 1_200_000),
            ],
        )
    }

    #[test]
    fn shows_today_prayers_and_the_next_countdown() {
        let schedule = build(&today(), Some(&tomorrow()), 2_000);

        assert_eq!(schedule.headline, "Next: Dhuhr in 10m");
        assert_eq!(
            schedule.rows,
            vec![
                "Fajr · 04:32",
                "Dhuhr · 11:55",
                "Asr · 15:18",
                "Maghrib · 17:58",
                "Isha · 19:12",
            ]
        );
    }

    #[test]
    fn skips_sunrise_when_looking_for_the_next_prayer() {
        let schedule = build(&today(), Some(&tomorrow()), 1_500);

        assert_eq!(schedule.headline, "Next: Dhuhr in 10m");
    }

    #[test]
    fn rolls_over_to_tomorrows_fajr_after_isha() {
        let schedule = build(&today(), Some(&tomorrow()), 950_000);

        assert_eq!(schedule.headline, "Next: Fajr in 3m");
    }

    #[test]
    fn keeps_todays_schedule_when_tomorrow_is_unavailable() {
        let schedule = build(&today(), None, 950_000);

        assert_eq!(schedule.headline, "Next prayer unavailable");
        assert_eq!(schedule.rows.len(), 5);
        assert!(schedule.rows.iter().all(|row| !row.contains("--:--")));
    }

    #[test]
    fn formats_long_countdowns_with_hours_and_minutes() {
        assert_eq!(describe_countdown(4_800_000, 0), "1h 20m");
        assert_eq!(describe_countdown(7_200_000, 0), "2h");
        assert_eq!(describe_countdown(540_000, 0), "9m");
    }

    #[test]
    fn formats_short_countdowns_without_minutes() {
        assert_eq!(describe_countdown(30_000, 0), "less than a minute");
        assert_eq!(describe_countdown(0, 0), "now");
    }

    #[test]
    fn unavailable_schedule_still_has_five_rows() {
        let schedule = TraySchedule::unavailable("Set up Nida to see prayer times");

        assert_eq!(schedule.headline, "Set up Nida to see prayer times");
        assert_eq!(schedule.rows.len(), 5);
        assert!(schedule.rows.iter().all(|row| row.contains("--:--")));
    }
}
