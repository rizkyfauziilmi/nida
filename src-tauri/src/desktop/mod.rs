//! Desktop lifecycle: the tray icon, its prayer schedule, native reminders,
//! and close-to-tray.
//!
//! Closing the main window hides it instead of exiting, so the app can keep
//! running in the background. The tray menu is the only way back to the window
//! and the only way to quit.
//!
//! If the tray cannot be created (for example on a Linux session without an
//! appindicator implementation), the app falls back to the normal behavior and
//! exits when the window is closed. Reminders keep working either way.

mod audio;
mod autostart;
pub(crate) mod commands;
mod error;
mod media;
mod reminders;
mod schedule;
mod sound;

use std::{
    collections::HashSet,
    sync::{
        Arc,
        atomic::{AtomicBool, AtomicU64, Ordering},
    },
    time::Duration,
};

use chrono::{NaiveDate, Utc};
use chrono_tz::Tz;
use serde_json::json;
use tauri::{
    App, AppHandle, Manager, Runtime, Window, WindowEvent,
    menu::{MenuBuilder, MenuItem, MenuItemBuilder, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

use crate::{
    prayer::{self, PrayerTimesRequest, PrayerTimesResponse},
    settings::{self, AdhanPreferences, AppSettings, Language},
};

use audio::AdhanPlayer;
use media::MediaPause;
use schedule::{TRAY_PRAYERS, TraySchedule};

/// Set after the tray icon is created, so the close handler knows the app can
/// stay alive without a visible window.
pub struct DesktopState {
    tray_ready: AtomicBool,
    settings_revision: AtomicU64,
    audio: Arc<AdhanPlayer>,
    media: MediaPause,
}

struct LoadedDay {
    date: NaiveDate,
    timezone: Tz,
    today: PrayerTimesResponse,
    tomorrow: Option<PrayerTimesResponse>,
    notifications: settings::NotificationPreferences,
    adhan: AdhanPreferences,
    language: Language,
}

fn day_needs_reload(
    cached_revision: u64,
    revision: u64,
    day: &LoadedDay,
    now: chrono::DateTime<Utc>,
) -> bool {
    cached_revision != revision || now.with_timezone(&day.timezone).date_naive() != day.date
}

struct TrayScheduleItems<R: Runtime> {
    headline: MenuItem<R>,
    prayers: Vec<MenuItem<R>>,
    stop_adhan: MenuItem<R>,
    show: MenuItem<R>,
    quit: MenuItem<R>,
}

pub(crate) fn apply_adhan_preferences<R: Runtime>(
    app: &AppHandle<R>,
    preferences: &AdhanPreferences,
) {
    let state = app.state::<DesktopState>();
    if !preferences.pause_media {
        state.media.resume();
    }
    state.audio.apply_preferences(preferences);
}

pub(crate) fn stop_audio<R: Runtime>(app: &AppHandle<R>) {
    app.state::<DesktopState>().audio.stop();
}

/// Delete the imported recording when the user returns to onboarding.
pub(crate) fn clear_custom_adhan_sound<R: Runtime>(app: &AppHandle<R>) {
    sound::remove_all(app);
}

/// Stop playback and restore any media paused by the Adhan before exit.
pub(crate) fn shutdown<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<DesktopState>();
    state.audio.stop();
    state.media.shutdown();
}

fn tray_headline(language: Language) -> &'static str {
    match language {
        Language::En => "Next prayer",
        Language::Id => "Waktu salat berikutnya",
    }
}

/// Action type attached to a prayer notification while its Adhan plays.
const ADHAN_ACTION_TYPE: &str = "adhan";
/// Action that stops the playing Adhan from the notification itself.
const STOP_ADHAN_ACTION: &str = "stop-adhan";

fn adhan_action_type(language: Language) -> tauri_plugin_notification::ActionType {
    use tauri_plugin_notification::{Action, ActionType};

    let title = match language {
        Language::En => "Stop Adhan",
        Language::Id => "Hentikan azan",
    };

    ActionType::builder(ADHAN_ACTION_TYPE)
        .actions(vec![Action::builder(STOP_ADHAN_ACTION, title).build()])
        .build()
}

fn register_notification_actions<R: Runtime>(app: &AppHandle<R>, language: Language) {
    use tauri_plugin_notification::NotificationExt;

    if let Err(error) = app
        .notification()
        .register_action_types(vec![adhan_action_type(language)])
    {
        crate::logs::record(
            app,
            crate::logs::LogLevel::Warn,
            crate::logs::LogSource::Notifications,
            "Notification actions unavailable",
            Some(json!({ "error": error.to_string() })),
        );
        return;
    }

    let handle = app.clone();
    if let Err(error) = app.notification().on_action(move |performed| {
        if performed.action_id() != STOP_ADHAN_ACTION {
            return;
        }

        handle.state::<DesktopState>().audio.stop();
        crate::logs::record(
            &handle,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Audio,
            "Adhan stopped from notification",
            None,
        );
    }) {
        crate::logs::record(
            app,
            crate::logs::LogLevel::Warn,
            crate::logs::LogSource::Notifications,
            "Notification actions unavailable",
            Some(json!({ "error": error.to_string() })),
        );
    }
}

pub(crate) fn settings_changed<R: Runtime>(app: &AppHandle<R>) {
    app.state::<DesktopState>()
        .settings_revision
        .fetch_add(1, Ordering::Relaxed);
}

pub fn setup<R: Runtime>(app: &App<R>) -> Result<(), Box<dyn std::error::Error>> {
    // Actions must be registered before any notification is shown, otherwise the
    // notification server drops the buttons.
    let language = settings::load_current(app.handle())
        .ok()
        .flatten()
        .map(|settings| settings.language)
        .unwrap_or_default();
    register_notification_actions(app.handle(), language);

    // Reminders are independent of the tray: a session without an appindicator
    // must still get prayer notifications and local Adhan playback.
    let tray = build_tray(app);
    let audio = Arc::new(AdhanPlayer::default());
    let media = MediaPause::default();
    let tray_ready = tray.is_ok();
    let _ = app.manage(DesktopState {
        tray_ready: AtomicBool::new(tray_ready),
        settings_revision: AtomicU64::new(0),
        audio: audio.clone(),
        media,
    });

    // Media resume must work even when the tray could not be created.
    let stop_adhan = tray.as_ref().ok().map(|items| items.stop_adhan.clone());
    monitor_playback(app.handle().clone(), audio.clone(), stop_adhan);

    match tray {
        Ok(items) => {
            crate::logs::record(
                app.handle(),
                crate::logs::LogLevel::Info,
                crate::logs::LogSource::Desktop,
                "System tray ready",
                None,
            );
            spawn_updates(app.handle().clone(), Some(items), audio);
            Ok(())
        }
        Err(error) => {
            spawn_updates(app.handle().clone(), None, audio);
            Err(error)
        }
    }
}

fn build_tray<R: Runtime>(
    app: &App<R>,
) -> Result<TrayScheduleItems<R>, Box<dyn std::error::Error>> {
    let language = settings::load_current(app.handle())
        .ok()
        .flatten()
        .map(|settings| settings.language)
        .unwrap_or_default();
    let headline = MenuItemBuilder::with_id("next", tray_headline(language))
        .enabled(false)
        .build(app)?;
    let prayers = TRAY_PRAYERS
        .iter()
        .map(|prayer| {
            let id = format!("tray-{}", prayer.label().to_lowercase());

            MenuItemBuilder::with_id(id, format!("{} · --:--", prayer.localized_label(language)))
                .enabled(false)
                .build(app)
        })
        .collect::<tauri::Result<Vec<_>>>()?;
    let separator_before = PredefinedMenuItem::separator(app)?;
    let separator_after = PredefinedMenuItem::separator(app)?;
    let stop_adhan = MenuItemBuilder::with_id(
        "stop-adhan",
        match language {
            Language::En => "Stop Adhan",
            Language::Id => "Hentikan azan",
        },
    )
    .enabled(false)
    .build(app)?;
    let show = MenuItemBuilder::with_id(
        "show",
        match language {
            Language::En => "Show Nida",
            Language::Id => "Tampilkan Nida",
        },
    )
    .build(app)?;
    let quit = MenuItemBuilder::with_id(
        "quit",
        match language {
            Language::En => "Quit",
            Language::Id => "Keluar",
        },
    )
    .build(app)?;

    let mut menu = MenuBuilder::new(app)
        .item(&headline)
        .item(&separator_before);
    for item in &prayers {
        menu = menu.item(item);
    }
    let menu = menu
        .item(&separator_after)
        .item(&stop_adhan)
        .item(&show)
        .item(&quit)
        .build()?;

    let icon = app
        .default_window_icon()
        .cloned()
        .ok_or("the bundled app icon is missing")?;

    TrayIconBuilder::with_id("main")
        .tooltip("Nida")
        .icon(icon)
        .menu(&menu)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "stop-adhan" => app.state::<DesktopState>().audio.stop(),
            "show" => show_main_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(TrayScheduleItems {
        headline,
        prayers,
        stop_adhan,
        show,
        quit,
    })
}

fn monitor_playback<R: Runtime>(
    app: AppHandle<R>,
    audio: Arc<AdhanPlayer>,
    stop_adhan: Option<MenuItem<R>>,
) {
    let monitor_app = app.clone();
    let spawned = std::thread::Builder::new()
        .name("nida-audio-monitor".to_string())
        .spawn(move || {
            loop {
                audio.wait_for_change();
                let playing = audio.is_playing();
                if let Some(stop_adhan) = &stop_adhan {
                    let _ = stop_adhan.set_enabled(playing);
                }
                if !playing {
                    monitor_app.state::<DesktopState>().media.resume();
                }
            }
        });

    if let Err(error) = spawned {
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Warn,
            crate::logs::LogSource::Desktop,
            "Adhan playback monitor unavailable",
            Some(json!({ "error": error.to_string() })),
        );
    }
}

fn spawn_updates<R: Runtime>(
    app: AppHandle<R>,
    items: Option<TrayScheduleItems<R>>,
    audio: Arc<AdhanPlayer>,
) {
    let error_app = app.clone();
    let spawned = std::thread::Builder::new()
        .name("nida-updates".to_string())
        .spawn(move || {
            let mut last: Option<TraySchedule> = None;
            let mut sent = HashSet::new();
            let mut cached_day: Option<(u64, Result<LoadedDay, &'static str>)> = None;

            loop {
                let now = Utc::now();
                let now_ms = now.timestamp_millis();
                let revision = app
                    .state::<DesktopState>()
                    .settings_revision
                    .load(Ordering::Relaxed);
                let reload_day = match &cached_day {
                    Some((cached_revision, Ok(day))) => {
                        day_needs_reload(*cached_revision, revision, day, now)
                    }
                    _ => true,
                };
                if reload_day {
                    cached_day = Some((revision, load_day(&app)));
                }
                let Some((_, day)) = cached_day.as_ref() else {
                    std::thread::sleep(Duration::from_secs(30));
                    continue;
                };

                if let Some(items) = &items {
                    let current = match day {
                        Ok(day) => {
                            schedule::build(&day.today, day.tomorrow.as_ref(), now_ms, day.language)
                        }
                        Err(message) => TraySchedule::unavailable(schedule::unavailable_message(
                            message,
                            settings::load_current(&app)
                                .ok()
                                .flatten()
                                .map(|settings| settings.language)
                                .unwrap_or_default(),
                        )),
                    };

                    if last.as_ref() != Some(&current) {
                        apply_schedule(&app, items, &current);
                        last = Some(current);
                    }
                }

                if let Ok(day) = day {
                    for effect in reminders::step_localized(
                        &day.today,
                        day.tomorrow.as_ref(),
                        &day.notifications,
                        &day.adhan,
                        now_ms,
                        &mut sent,
                        day.language,
                    ) {
                        let reminder = &effect.reminder;
                        if effect.pause_media {
                            match app.state::<DesktopState>().media.pause_playing() {
                                Ok(0) => {}
                                Ok(sessions) => crate::logs::record(
                                    &app,
                                    crate::logs::LogLevel::Info,
                                    crate::logs::LogSource::Desktop,
                                    "Media paused for Adhan",
                                    Some(json!({ "sessions": sessions })),
                                ),
                                Err(error) => crate::logs::record(
                                    &app,
                                    crate::logs::LogLevel::Warn,
                                    crate::logs::LogSource::Desktop,
                                    "Media pause unavailable",
                                    Some(json!({ "error": error })),
                                ),
                            }
                        }

                        let adhan_started = if reminder.play_adhan {
                            let custom = sound::load(&app, day.adhan.custom_sound.as_deref());
                            if day.adhan.custom_sound.is_some() && custom.is_none() {
                                crate::logs::record(
                                    &app,
                                    crate::logs::LogLevel::Warn,
                                    crate::logs::LogSource::Audio,
                                    "Custom Adhan sound unavailable",
                                    None,
                                );
                            }
                            match audio.play(
                                Some(reminder.prayer),
                                effect.adhan_volume,
                                custom,
                                day.adhan.fade_in,
                            ) {
                                Ok(()) => {
                                    crate::logs::record(
                                        &app,
                                        crate::logs::LogLevel::Info,
                                        crate::logs::LogSource::Audio,
                                        "Scheduled Adhan started",
                                        None,
                                    );
                                    true
                                }
                                Err(error) => {
                                    crate::logs::record(
                                        &app,
                                        crate::logs::LogLevel::Error,
                                        crate::logs::LogSource::Audio,
                                        "Adhan playback failed",
                                        Some(json!({ "error": error })),
                                    );
                                    false
                                }
                            }
                        } else {
                            false
                        };

                        if effect.pause_media && !adhan_started {
                            app.state::<DesktopState>().media.resume();
                        }

                        if reminder.send_notification {
                            notify(&app, reminder, adhan_started, day.language);
                        }
                    }
                }

                std::thread::sleep(Duration::from_secs(30));
            }
        });

    if let Err(error) = spawned {
        crate::logs::record(
            &error_app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Desktop,
            "Desktop updates unavailable",
            Some(json!({ "error": error.to_string() })),
        );
    }
}

fn notify<R: Runtime>(
    app: &AppHandle<R>,
    reminder: &reminders::Reminder,
    adhan_started: bool,
    language: Language,
) {
    use tauri_plugin_notification::NotificationExt;

    let body = reminder.localized_notification_body(
        adhan_started,
        app.state::<DesktopState>()
            .tray_ready
            .load(Ordering::Relaxed),
        language,
    );

    let mut builder = app
        .notification()
        .builder()
        .title(reminder.title.as_str())
        .body(body);

    // The button only appears when there is a playback to stop.
    if adhan_started {
        builder = builder.action_type_id(ADHAN_ACTION_TYPE);
    }

    match builder.show() {
        Ok(()) => crate::logs::record(
            app,
            crate::logs::LogLevel::Info,
            crate::logs::LogSource::Notifications,
            "Desktop notification delivered",
            Some(json!({
                "prayer": format!("{:?}", reminder.prayer),
                "adhanStarted": adhan_started,
            })),
        ),
        Err(error) => crate::logs::record(
            app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::Notifications,
            "Desktop notification failed",
            Some(json!({ "error": error.to_string() })),
        ),
    }
}

fn load_day<R: Runtime>(app: &AppHandle<R>) -> Result<LoadedDay, &'static str> {
    let settings = match settings::load_current(app) {
        Ok(Some(settings)) => settings,
        Ok(None) => return Err("Set up Nida to see prayer times"),
        Err(_) => return Err("Prayer times unavailable"),
    };

    let Ok(timezone) = settings.location.timezone.parse::<Tz>() else {
        return Err("Prayer times unavailable");
    };

    let now = Utc::now();
    let date = now.with_timezone(&timezone).date_naive();
    let tomorrow = date.succ_opt();
    let today =
        prayer::calculate(request(&settings, date)).map_err(|_| "Prayer times unavailable")?;
    let tomorrow = tomorrow.and_then(|date| prayer::calculate(request(&settings, date)).ok());

    Ok(LoadedDay {
        date,
        timezone,
        today,
        tomorrow,
        notifications: settings.notifications,
        adhan: settings.adhan,
        language: settings.language,
    })
}

fn request(settings: &AppSettings, date: NaiveDate) -> PrayerTimesRequest {
    PrayerTimesRequest {
        date: date.format("%Y-%m-%d").to_string(),
        latitude: settings.location.latitude,
        longitude: settings.location.longitude,
        timezone: settings.location.timezone.clone(),
        method: settings.calculation.method,
        madhab: settings.calculation.madhab,
        high_latitude_rule: settings.calculation.high_latitude_rule,
        polar_estimation: settings.calculation.polar_estimation,
        rounding: settings.calculation.rounding,
        adjustments_minutes: settings.calculation.adjustments_minutes,
        custom_angles: settings.calculation.custom_angles,
    }
}

fn apply_schedule<R: Runtime>(
    app: &AppHandle<R>,
    items: &TrayScheduleItems<R>,
    schedule: &TraySchedule,
) {
    let _ = items.headline.set_text(&schedule.headline);

    for (item, row) in items.prayers.iter().zip(schedule.rows.iter()) {
        let _ = item.set_text(row);
    }

    let language = settings::load_current(app)
        .ok()
        .flatten()
        .map(|settings| settings.language)
        .unwrap_or_default();
    let _ = items.show.set_text(match language {
        Language::En => "Show Nida",
        Language::Id => "Tampilkan Nida",
    });
    let _ = items.quit.set_text(match language {
        Language::En => "Quit",
        Language::Id => "Keluar",
    });
    let _ = items.stop_adhan.set_text(match language {
        Language::En => "Stop Adhan",
        Language::Id => "Hentikan azan",
    });

    if let Some(tray) = app.tray_by_id("main") {
        let _ = tray.set_tooltip(Some(format!("Nida · {}", schedule.headline)));
    }
}

pub fn on_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else {
        return;
    };

    let app = window.app_handle();
    let close_behavior = settings::load_current(app)
        .ok()
        .flatten()
        .map(|settings| settings.desktop.close_behavior)
        .unwrap_or_default();

    if close_behavior == settings::WindowCloseBehavior::QuitApplication {
        app.exit(0);
        return;
    }

    if !app
        .state::<DesktopState>()
        .tray_ready
        .load(Ordering::Relaxed)
    {
        return;
    }

    api.prevent_close();
    let _ = window.hide();
}

/// Hide only autostart launches when the saved preference requests it.
pub fn started_hidden<R: Runtime>(app: &AppHandle<R>) -> bool {
    std::env::args_os().any(|arg| arg.to_str() == Some("--hidden"))
        && settings::load_current(app)
            .ok()
            .flatten()
            .is_some_and(|settings| settings.desktop.start_hidden)
}

pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::TimeZone;

    fn loaded_day(date: &str) -> LoadedDay {
        LoadedDay {
            date: NaiveDate::parse_from_str(date, "%Y-%m-%d").expect("valid date"),
            timezone: "Asia/Jakarta".parse().expect("valid timezone"),
            today: PrayerTimesResponse {
                date: date.to_string(),
                timezone: "Asia/Jakarta".to_string(),
                method: crate::prayer::CalculationMethod::MuslimWorldLeague,
                madhab: crate::prayer::Madhab::Shafi,
                times: Vec::new(),
                notes: Vec::new(),
                reference_latitude: None,
            },
            tomorrow: None,
            notifications: Default::default(),
            adhan: Default::default(),
            language: Language::En,
        }
    }

    #[test]
    fn notification_exposes_one_localized_stop_action() {
        for (language, title) in [
            (Language::En, "Stop Adhan"),
            (Language::Id, "Hentikan azan"),
        ] {
            let action_type = adhan_action_type(language);

            assert_eq!(action_type.id(), ADHAN_ACTION_TYPE);
            assert_eq!(action_type.actions().len(), 1);
            assert_eq!(action_type.actions()[0].id(), STOP_ADHAN_ACTION);
            assert_eq!(action_type.actions()[0].title(), title);
        }
    }

    #[test]
    fn cached_day_reloads_when_settings_revision_changes() {
        let day = loaded_day("2026-12-10");
        let now = Utc.with_ymd_and_hms(2026, 12, 10, 12, 0, 0).unwrap();

        assert!(day_needs_reload(4, 5, &day, now));
    }

    #[test]
    fn cached_day_reloads_at_local_midnight() {
        let day = loaded_day("2026-12-10");
        let now = Utc.with_ymd_and_hms(2026, 12, 10, 17, 0, 0).unwrap();

        assert!(day_needs_reload(4, 4, &day, now));
    }
}
