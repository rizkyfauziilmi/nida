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

pub(crate) mod commands;
mod error;
mod reminders;
mod schedule;

use std::{
    collections::HashSet,
    sync::atomic::{AtomicBool, Ordering},
    time::Duration,
};

use chrono::{NaiveDate, Utc};
use chrono_tz::Tz;
use tauri::{
    App, AppHandle, Manager, Runtime, Window, WindowEvent,
    menu::{MenuBuilder, MenuItem, MenuItemBuilder, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

use crate::{
    prayer::{self, PrayerTimesRequest, PrayerTimesResponse},
    settings::{self, AppSettings},
};

use schedule::{TRAY_PRAYERS, TraySchedule};

/// Set after the tray icon is created, so the close handler knows the app can
/// stay alive without a visible window.
#[derive(Default)]
pub struct DesktopState {
    tray_ready: AtomicBool,
}

struct TrayScheduleItems<R: Runtime> {
    headline: MenuItem<R>,
    prayers: Vec<MenuItem<R>>,
}

pub fn setup<R: Runtime>(app: &App<R>) -> Result<(), Box<dyn std::error::Error>> {
    app.manage(DesktopState::default());

    // Reminders are independent of the tray: a session without an appindicator
    // must still get prayer notifications.
    match build_tray(app) {
        Ok(items) => {
            app.state::<DesktopState>()
                .tray_ready
                .store(true, Ordering::Relaxed);
            spawn_updates(app.handle().clone(), Some(items));
            Ok(())
        }
        Err(error) => {
            spawn_updates(app.handle().clone(), None);
            Err(error)
        }
    }
}

fn build_tray<R: Runtime>(
    app: &App<R>,
) -> Result<TrayScheduleItems<R>, Box<dyn std::error::Error>> {
    let headline = MenuItemBuilder::with_id("next", "Next prayer")
        .enabled(false)
        .build(app)?;
    let prayers = TRAY_PRAYERS
        .iter()
        .map(|prayer| {
            let id = format!("tray-{}", prayer.label().to_lowercase());

            MenuItemBuilder::with_id(id, format!("{} · --:--", prayer.label()))
                .enabled(false)
                .build(app)
        })
        .collect::<tauri::Result<Vec<_>>>()?;
    let separator_before = PredefinedMenuItem::separator(app)?;
    let separator_after = PredefinedMenuItem::separator(app)?;
    let show = MenuItemBuilder::with_id("show", "Show Nida").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;

    let mut menu = MenuBuilder::new(app)
        .item(&headline)
        .item(&separator_before);
    for item in &prayers {
        menu = menu.item(item);
    }
    let menu = menu
        .item(&separator_after)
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

    Ok(TrayScheduleItems { headline, prayers })
}

fn spawn_updates<R: Runtime>(app: AppHandle<R>, items: Option<TrayScheduleItems<R>>) {
    let spawned = std::thread::Builder::new()
        .name("nida-updates".to_string())
        .spawn(move || {
            let mut last: Option<TraySchedule> = None;
            let mut sent = HashSet::new();

            loop {
                let now_ms = Utc::now().timestamp_millis();
                let day = load_day(&app);

                if let Some(items) = &items {
                    let current = match &day {
                        Ok((today, tomorrow, _)) => schedule::build(today, tomorrow, now_ms),
                        Err(message) => TraySchedule::unavailable(*message),
                    };

                    if last.as_ref() != Some(&current) {
                        apply_schedule(&app, items, &current);
                        last = Some(current);
                    }
                }

                if let Ok((today, tomorrow, preferences)) = &day {
                    for reminder in reminders::due(today, tomorrow, preferences, now_ms, &mut sent)
                    {
                        notify(&app, &reminder);
                    }
                }

                std::thread::sleep(Duration::from_secs(30));
            }
        });

    if let Err(error) = spawned {
        eprintln!("desktop updates unavailable: {error}");
    }
}

fn notify<R: Runtime>(app: &AppHandle<R>, reminder: &reminders::Reminder) {
    use tauri_plugin_notification::NotificationExt;

    if let Err(error) = app
        .notification()
        .builder()
        .title(reminder.title.as_str())
        .body(reminder.body.as_str())
        .show()
    {
        eprintln!("desktop notification failed: {error}");
    }
}

fn load_day<R: Runtime>(
    app: &AppHandle<R>,
) -> Result<
    (
        PrayerTimesResponse,
        PrayerTimesResponse,
        settings::NotificationPreferences,
    ),
    &'static str,
> {
    let settings = match settings::load_current(app) {
        Ok(Some(settings)) => settings,
        Ok(None) => return Err("Set up Nida to see prayer times"),
        Err(_) => return Err("Prayer times unavailable"),
    };

    let Ok(timezone) = settings.location.timezone.parse::<Tz>() else {
        return Err("Prayer times unavailable");
    };

    let now = Utc::now();
    let today = now.with_timezone(&timezone).date_naive();
    let Some(tomorrow) = today.succ_opt() else {
        return Err("Prayer times unavailable");
    };

    match (
        prayer::calculate(request(&settings, today)),
        prayer::calculate(request(&settings, tomorrow)),
    ) {
        (Ok(today), Ok(tomorrow)) => Ok((today, tomorrow, settings.notifications)),
        _ => Err("Prayer times unavailable"),
    }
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
