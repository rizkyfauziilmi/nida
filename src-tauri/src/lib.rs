use tauri::webview::{PermissionKind, PermissionResponse};

mod desktop;
pub mod locations;
mod logs;
pub mod prayer;
pub mod qibla;
pub mod settings;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        // The location step asks for geolocation only after a user click. The
        // OS still applies its own location permission on top of this.
        .on_permission_request(|_, kind| match kind {
            PermissionKind::Geolocation => PermissionResponse::Allow,
            _ => PermissionResponse::Default,
        })
        // Single-instance must be the first plugin so a second launch exits
        // before it can open the settings store.
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            desktop::show_main_window(app);
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .args(["--hidden"])
                .app_name("Nida")
                .build(),
        )
        .setup(|app| {
            logs::initialize(app);
            let tray_ready = match desktop::setup(app) {
                Ok(()) => true,
                Err(error) => {
                    // Without a tray there is no way to restore or quit a
                    // hidden window, so keep the normal close-to-exit behavior.
                    logs::record(
                        app.handle(),
                        logs::LogLevel::Error,
                        logs::LogSource::Desktop,
                        "System tray unavailable",
                        Some(serde_json::json!({ "error": error.to_string() })),
                    );
                    false
                }
            };

            // Keep the window visible if startup settings or tray setup fail.
            if !desktop::started_hidden(app.handle()) || !tray_ready {
                desktop::show_main_window(app.handle());
            }

            Ok(())
        })
        .on_window_event(desktop::on_window_event)
        .invoke_handler(tauri::generate_handler![
            prayer::commands::get_prayer_times,
            qibla::commands::get_qibla_direction,
            locations::commands::search_cities,
            locations::commands::nearest_city,
            locations::commands::list_timezones,
            settings::commands::get_settings,
            settings::commands::save_settings,
            settings::commands::reset_settings,
            desktop::commands::get_launch_at_login,
            desktop::commands::set_launch_at_login,
            desktop::commands::preview_adhan,
            desktop::commands::pick_adhan_sound,
            desktop::commands::clear_adhan_sound,
            desktop::commands::stop_adhan,
            desktop::commands::adhan_playing,
            logs::commands::list_logs,
            logs::commands::append_log,
            logs::commands::clear_logs,
            logs::commands::open_issue_report,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::ExitRequested { .. } = event {
            desktop::shutdown(app_handle);
        }
    });
}
