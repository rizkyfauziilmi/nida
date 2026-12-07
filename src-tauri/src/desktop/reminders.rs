//! Reminder decisions for native notifications.
//!
//! Pure: given today's and tomorrow's schedule plus the current instant, decide
//! which notifications are due. [`super`] owns the clock, the timer thread, and
//! the actual system notification.
//!
//! A notification fires inside a short window after its trigger. Without that
//! window, waking from suspend would replay every reminder that was missed.

use std::collections::HashSet;

use crate::prayer::PrayerTimesResponse;

use super::schedule::{TRAY_PRAYERS, clock};

/// How long before the prayer the pre-reminder fires.
pub const PRE_REMINDER_MINUTES: i64 = 10;

const PRE_REMINDER_MS: i64 = PRE_REMINDER_MINUTES * 60_000;
/// A trigger older than this is stale: the app was suspended or closed.
const GRACE_MS: i64 = 5 * 60_000;
/// Fired triggers are pruned once they are older than both shown days.
const RETENTION_MS: i64 = 2 * 24 * 60 * 60 * 1000;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Reminder {
    /// Trigger instant, used to deduplicate across ticks.
    pub trigger_ms: i64,
    pub title: String,
    pub body: String,
}

/// Reminders due at `now_ms` that are not in `sent` yet.
///
/// `sent` is updated in place so the caller can keep it across ticks.
pub fn due(
    today: &PrayerTimesResponse,
    tomorrow: &PrayerTimesResponse,
    now_ms: i64,
    sent: &mut HashSet<i64>,
) -> Vec<Reminder> {
    sent.retain(|trigger| *trigger > now_ms - RETENTION_MS);

    let due: Vec<Reminder> = today
        .times
        .iter()
        .chain(tomorrow.times.iter())
        .filter(|time| TRAY_PRAYERS.contains(&time.prayer))
        .flat_map(|time| {
            [
                (
                    time.epoch_ms - PRE_REMINDER_MS,
                    format!("{} in {PRE_REMINDER_MINUTES} minutes", time.prayer.label()),
                ),
                (
                    time.epoch_ms,
                    format!("It is time for {}", time.prayer.label()),
                ),
            ]
            .map(|(trigger_ms, title)| Reminder {
                trigger_ms,
                title,
                body: format!("Scheduled for {}.", clock(&time.local)),
            })
        })
        .filter(|reminder| now_ms >= reminder.trigger_ms && now_ms - reminder.trigger_ms < GRACE_MS)
        .filter(|reminder| !sent.contains(&reminder.trigger_ms))
        .collect();

    for reminder in &due {
        sent.insert(reminder.trigger_ms);
    }

    due
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::prayer::{
        CalculationMethod, Madhab, Prayer, PrayerTime, PrayerTimesResponse, TimeStatus,
    };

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

    const PRE: i64 = PRE_REMINDER_MS;

    fn today() -> PrayerTimesResponse {
        response(
            "2026-12-07",
            vec![
                time(Prayer::Fajr, "2026-12-07T04:32:00+07:00", 10 * PRE),
                time(Prayer::Sunrise, "2026-12-07T05:48:00+07:00", 20 * PRE),
                time(Prayer::Dhuhr, "2026-12-07T11:55:00+07:00", 30 * PRE),
                time(Prayer::Asr, "2026-12-07T15:18:00+07:00", 40 * PRE),
                time(Prayer::Maghrib, "2026-12-07T17:58:00+07:00", 50 * PRE),
                time(Prayer::Isha, "2026-12-07T19:12:00+07:00", 60 * PRE),
            ],
        )
    }

    fn tomorrow() -> PrayerTimesResponse {
        response(
            "2026-12-08",
            vec![time(Prayer::Fajr, "2026-12-08T04:33:00+07:00", 80 * PRE)],
        )
    }

    #[test]
    fn fires_the_pre_reminder_ten_minutes_before() {
        let mut sent = HashSet::new();
        let reminders = due(&today(), &tomorrow(), 29 * PRE, &mut sent);

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "Dhuhr in 10 minutes");
        assert_eq!(reminders[0].body, "Scheduled for 11:55.");
        assert!(sent.contains(&(29 * PRE)));
    }

    #[test]
    fn fires_at_the_prayer_time() {
        let mut sent = HashSet::new();
        let reminders = due(&today(), &tomorrow(), 30 * PRE, &mut sent);

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "It is time for Dhuhr");
    }

    #[test]
    fn does_not_repeat_an_already_sent_reminder() {
        let mut sent = HashSet::new();
        let first = due(&today(), &tomorrow(), 30 * PRE, &mut sent);
        let second = due(&today(), &tomorrow(), 30 * PRE + 1, &mut sent);

        assert_eq!(first.len(), 1);
        assert!(second.is_empty());
    }

    #[test]
    fn skips_triggers_that_are_too_old() {
        let mut sent = HashSet::new();
        let reminders = due(&today(), &tomorrow(), 30 * PRE + GRACE_MS, &mut sent);

        assert!(reminders.is_empty());
    }

    #[test]
    fn does_not_remind_for_sunrise() {
        let mut sent = HashSet::new();

        assert!(due(&today(), &tomorrow(), 20 * PRE, &mut sent).is_empty());
    }

    #[test]
    fn rolls_over_to_tomorrows_fajr() {
        let mut sent = HashSet::new();
        let reminders = due(&today(), &tomorrow(), 80 * PRE - PRE, &mut sent);

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "Fajr in 10 minutes");
    }
}
