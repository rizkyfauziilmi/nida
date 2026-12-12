//! Pure due decisions for native notifications and local Adhan playback.
//!
//! Given both prayer schedules and the current instant, decide which outputs are
//! due. [`super`] owns the clock, timer thread, and system/audio calls.
//!
//! A notification fires inside a short window after its trigger. Without that
//! window, waking from suspend would replay every reminder that was missed.

use std::collections::HashSet;

use crate::{
    prayer::{Prayer, PrayerTimesResponse},
    settings::{AdhanPreferences, Language, NotificationPreferences},
};

use super::schedule::{TRAY_PRAYERS, clock};

const MILLIS_PER_MINUTE: i64 = 60_000;
/// A trigger older than this is stale: the app was suspended or closed.
const GRACE_MS: i64 = 5 * 60_000;
/// Fired triggers are pruned once they are older than both shown days.
const RETENTION_MS: i64 = 2 * 24 * 60 * 60 * 1000;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Reminder {
    /// Trigger instant, used to deduplicate across ticks.
    pub trigger_ms: i64,
    pub prayer: Prayer,
    pub send_notification: bool,
    pub play_adhan: bool,
    pub title: String,
    pub body: String,
}

/// A reminder decision plus the runtime value needed to execute its effects.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DeliveryEffect {
    pub reminder: Reminder,
    pub adhan_volume: u8,
    pub pause_media: bool,
}

impl Reminder {
    #[cfg(test)]
    pub fn notification_body(&self, adhan_started: bool, tray_available: bool) -> String {
        self.localized_notification_body(adhan_started, tray_available, Language::En)
    }

    pub fn localized_notification_body(
        &self,
        adhan_started: bool,
        tray_available: bool,
        language: Language,
    ) -> String {
        if !adhan_started {
            return self.body.clone();
        }

        let stop_hint = if tray_available {
            match language {
                Language::En => "Stop it here or from the Nida tray menu.",
                Language::Id => "Hentikan di sini atau lewat menu baki Nida.",
            }
        } else {
            match language {
                Language::En => "Stop it in Nida's audio settings.",
                Language::Id => "Hentikan melalui pengaturan audio Nida.",
            }
        };

        let playing = match language {
            Language::En => "Adhan is playing.",
            Language::Id => "Azan sedang diputar.",
        };

        format!("{} {playing} {stop_hint}", self.body)
    }
}

/// Reminders due at `now_ms` that are not in `sent` yet.
///
/// `sent` is updated in place so the caller can keep it across ticks.
#[cfg(test)]
pub fn due(
    today: &PrayerTimesResponse,
    tomorrow: Option<&PrayerTimesResponse>,
    notifications: &NotificationPreferences,
    adhan: &AdhanPreferences,
    now_ms: i64,
    sent: &mut HashSet<i64>,
) -> Vec<Reminder> {
    due_localized(
        today,
        tomorrow,
        notifications,
        adhan,
        now_ms,
        sent,
        Language::En,
    )
}

pub fn due_localized(
    today: &PrayerTimesResponse,
    tomorrow: Option<&PrayerTimesResponse>,
    notifications: &NotificationPreferences,
    adhan: &AdhanPreferences,
    now_ms: i64,
    sent: &mut HashSet<i64>,
    language: Language,
) -> Vec<Reminder> {
    sent.retain(|trigger| *trigger > now_ms - RETENTION_MS);

    let due: Vec<Reminder> = today
        .times
        .iter()
        .chain(tomorrow.into_iter().flat_map(|day| day.times.iter()))
        .filter(|time| TRAY_PRAYERS.contains(&time.prayer))
        .flat_map(|time| {
            let pre_reminder_ms = i64::from(notifications.pre_reminder_minutes) * MILLIS_PER_MINUTE;
            [
                (
                    time.epoch_ms - pre_reminder_ms,
                    match language {
                        Language::En => format!(
                            "{} in {} minutes",
                            time.prayer.localized_label(language),
                            notifications.pre_reminder_minutes
                        ),
                        Language::Id => format!(
                            "{} dalam {} menit",
                            time.prayer.localized_label(language),
                            notifications.pre_reminder_minutes
                        ),
                    },
                    true,
                ),
                (
                    time.epoch_ms,
                    match language {
                        Language::En => {
                            format!("It is time for {}", time.prayer.localized_label(language))
                        }
                        Language::Id => format!("Waktu {}", time.prayer.localized_label(language)),
                    },
                    false,
                ),
            ]
            .map(|(trigger_ms, title, is_pre_reminder)| Reminder {
                trigger_ms,
                prayer: time.prayer,
                send_notification: notifications.enabled
                    && (!is_pre_reminder || notifications.pre_reminder_enabled),
                play_adhan: !is_pre_reminder
                    && adhan.enabled
                    && !adhan.muted_prayers.contains(&time.prayer),
                title,
                body: match language {
                    Language::En => format!("Scheduled for {}.", clock(&time.local, language)),
                    Language::Id => format!("Terjadwal pukul {}.", clock(&time.local, language)),
                },
            })
        })
        .filter(|reminder| now_ms >= reminder.trigger_ms && now_ms - reminder.trigger_ms < GRACE_MS)
        .filter(|reminder| !sent.contains(&reminder.trigger_ms))
        .collect();

    for reminder in &due {
        sent.insert(reminder.trigger_ms);
    }

    due.into_iter()
        .filter(|reminder| reminder.send_notification || reminder.play_adhan)
        .collect()
}

/// Build the effects the desktop runtime should execute for this tick.
#[cfg(test)]
pub fn step(
    today: &PrayerTimesResponse,
    tomorrow: Option<&PrayerTimesResponse>,
    notifications: &NotificationPreferences,
    adhan: &AdhanPreferences,
    now_ms: i64,
    sent: &mut HashSet<i64>,
) -> Vec<DeliveryEffect> {
    step_localized(
        today,
        tomorrow,
        notifications,
        adhan,
        now_ms,
        sent,
        Language::En,
    )
}

pub fn step_localized(
    today: &PrayerTimesResponse,
    tomorrow: Option<&PrayerTimesResponse>,
    notifications: &NotificationPreferences,
    adhan: &AdhanPreferences,
    now_ms: i64,
    sent: &mut HashSet<i64>,
    language: Language,
) -> Vec<DeliveryEffect> {
    due_localized(
        today,
        tomorrow,
        notifications,
        adhan,
        now_ms,
        sent,
        language,
    )
    .into_iter()
    .map(|reminder| DeliveryEffect {
        pause_media: reminder.play_adhan && adhan.pause_media,
        reminder,
        adhan_volume: adhan.volume,
    })
    .collect()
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

    const PRE: i64 = 10 * MILLIS_PER_MINUTE;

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
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences {
                enabled: true,
                ..AdhanPreferences::default()
            },
            29 * PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert!(!reminders[0].play_adhan);
        assert_eq!(reminders[0].title, "Dhuhr in 10 minutes");
        assert_eq!(reminders[0].body, "Scheduled for 11:55.");
        assert!(sent.contains(&(29 * PRE)));
    }

    #[test]
    fn uses_the_selected_pre_reminder_interval() {
        let preferences = NotificationPreferences {
            pre_reminder_minutes: 5,
            ..NotificationPreferences::default()
        };
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &preferences,
            &AdhanPreferences::default(),
            30 * PRE - 5 * MILLIS_PER_MINUTE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "Dhuhr in 5 minutes");
    }

    #[test]
    fn disables_pre_reminders_without_disabling_prayer_notifications() {
        let preferences = NotificationPreferences {
            pre_reminder_enabled: false,
            ..NotificationPreferences::default()
        };
        let mut sent = HashSet::new();

        assert!(
            due(
                &today(),
                Some(&tomorrow()),
                &preferences,
                &AdhanPreferences::default(),
                29 * PRE,
                &mut sent,
            )
            .is_empty()
        );
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &preferences,
            &AdhanPreferences::default(),
            30 * PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "It is time for Dhuhr");
    }

    #[test]
    fn disabled_notifications_skip_due_reminders_without_replaying_them() {
        let mut preferences = NotificationPreferences {
            enabled: false,
            ..NotificationPreferences::default()
        };
        let mut sent = HashSet::new();

        assert!(
            due(
                &today(),
                Some(&tomorrow()),
                &preferences,
                &AdhanPreferences::default(),
                30 * PRE,
                &mut sent,
            )
            .is_empty()
        );
        preferences.enabled = true;
        assert!(
            due(
                &today(),
                Some(&tomorrow()),
                &preferences,
                &AdhanPreferences::default(),
                30 * PRE,
                &mut sent,
            )
            .is_empty()
        );
    }

    #[test]
    fn plays_adhan_independently_of_notifications_and_respects_prayer_mutes() {
        let notifications = NotificationPreferences {
            enabled: false,
            ..NotificationPreferences::default()
        };
        let adhan = AdhanPreferences {
            enabled: true,
            ..AdhanPreferences::default()
        };
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &notifications,
            &adhan,
            30 * PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert!(!reminders[0].send_notification);
        assert!(reminders[0].play_adhan);

        let muted = AdhanPreferences {
            muted_prayers: vec![Prayer::Dhuhr],
            ..adhan
        };
        let mut sent = HashSet::new();
        assert!(
            due(
                &today(),
                Some(&tomorrow()),
                &notifications,
                &muted,
                30 * PRE,
                &mut sent
            )
            .is_empty()
        );
    }

    #[test]
    fn notification_points_to_tray_stop_when_audio_starts() {
        let mut sent = HashSet::new();
        let adhan = AdhanPreferences {
            enabled: true,
            ..AdhanPreferences::default()
        };
        let reminder = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &adhan,
            30 * PRE,
            &mut sent,
        )
        .remove(0);

        assert_eq!(
            reminder.notification_body(true, true),
            "Scheduled for 11:55. Adhan is playing. Stop it here or from the Nida tray menu."
        );
        assert_eq!(
            reminder.notification_body(true, false),
            "Scheduled for 11:55. Adhan is playing. Stop it in Nida's audio settings."
        );
        assert_eq!(
            reminder.notification_body(false, true),
            "Scheduled for 11:55."
        );
    }

    #[test]
    fn indonesian_body_localizes_the_playing_sentence() {
        let mut sent = HashSet::new();
        let adhan = AdhanPreferences {
            enabled: true,
            ..AdhanPreferences::default()
        };
        let reminder = due_localized(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &adhan,
            30 * PRE,
            &mut sent,
            Language::Id,
        )
        .remove(0);

        assert_eq!(
            reminder.localized_notification_body(true, true, Language::Id),
            "Terjadwal pukul 11.55. Azan sedang diputar. Hentikan di sini atau lewat menu baki Nida."
        );
    }

    #[test]
    fn fires_at_the_prayer_time() {
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            30 * PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "It is time for Dhuhr");
    }

    #[test]
    fn does_not_repeat_an_already_sent_reminder() {
        let mut sent = HashSet::new();
        let first = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            30 * PRE,
            &mut sent,
        );
        let second = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            30 * PRE + 1,
            &mut sent,
        );

        assert_eq!(first.len(), 1);
        assert!(second.is_empty());
    }

    #[test]
    fn skips_triggers_that_are_too_old() {
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            30 * PRE + GRACE_MS,
            &mut sent,
        );

        assert!(reminders.is_empty());
    }

    #[test]
    fn does_not_remind_for_sunrise() {
        let mut sent = HashSet::new();

        assert!(
            due(
                &today(),
                Some(&tomorrow()),
                &NotificationPreferences::default(),
                &AdhanPreferences::default(),
                20 * PRE,
                &mut sent
            )
            .is_empty()
        );
    }

    #[test]
    fn rolls_over_to_tomorrows_fajr() {
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            80 * PRE - PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "Fajr in 10 minutes");
    }

    #[test]
    fn fires_todays_reminders_when_tomorrow_is_unavailable() {
        let mut sent = HashSet::new();
        let reminders = due(
            &today(),
            None,
            &NotificationPreferences::default(),
            &AdhanPreferences::default(),
            30 * PRE,
            &mut sent,
        );

        assert_eq!(reminders.len(), 1);
        assert_eq!(reminders[0].title, "It is time for Dhuhr");
    }

    #[test]
    fn step_plans_audio_and_notification_for_a_due_prayer() {
        let mut sent = HashSet::new();
        let adhan = AdhanPreferences {
            enabled: true,
            volume: 63,
            pause_media: true,
            ..AdhanPreferences::default()
        };

        let effects = step(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &adhan,
            30 * PRE,
            &mut sent,
        );

        assert_eq!(effects.len(), 1);
        assert!(effects[0].reminder.send_notification);
        assert!(effects[0].reminder.play_adhan);
        assert!(effects[0].pause_media);
        assert_eq!(effects[0].adhan_volume, 63);
    }

    #[test]
    fn step_does_not_pause_media_for_a_pre_reminder() {
        let mut sent = HashSet::new();
        let adhan = AdhanPreferences {
            enabled: true,
            pause_media: true,
            ..AdhanPreferences::default()
        };

        let effects = step(
            &today(),
            Some(&tomorrow()),
            &NotificationPreferences::default(),
            &adhan,
            29 * PRE,
            &mut sent,
        );

        assert_eq!(effects.len(), 1);
        assert!(!effects[0].reminder.play_adhan);
        assert!(!effects[0].pause_media);
    }
}
