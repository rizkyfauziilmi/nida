//! Desktop lifecycle: the tray icon and close-to-tray behavior.
//!
//! Closing the main window hides it instead of exiting, so the app can keep
//! running in the background. The tray menu is the only way back to the window
//! and the only way to quit.
//!
//! If the tray cannot be created (for example on a Linux session without an
//! appindicator implementation), the app falls back to the normal behavior and
//! exits when the window is closed.

pub(crate) mod commands;
mod error;

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{
    App, AppHandle, Manager, Runtime, Window, WindowEvent,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

/// Set after the tray icon is created, so the close handler knows the app can
/// stay alive without a visible window.
#[derive(Default)]
pub struct DesktopState {
    tray_ready: AtomicBool,
}

pub fn setup<R: Runtime>(app: &App<R>) -> Result<(), Box<dyn std::error::Error>> {
    app.manage(DesktopState::default());

    let show = MenuItemBuilder::with_id("show", "Show Nida").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;
    let menu = MenuBuilder::new(app).items(&[&show, &quit]).build()?;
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

    app.state::<DesktopState>()
        .tray_ready
        .store(true, Ordering::Relaxed);

    Ok(())
}

pub fn on_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else {
        return;
    };

    if !window
        .app_handle()
        .state::<DesktopState>()
        .tray_ready
        .load(Ordering::Relaxed)
    {
        return;
    }

    api.prevent_close();
    let _ = window.hide();
}

/// Autostart launches the app with `--hidden`, so signing in does not open the
/// window over the user's desktop.
pub fn started_hidden() -> bool {
    std::env::args_os().any(|arg| arg.to_str() == Some("--hidden"))
}

pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}
