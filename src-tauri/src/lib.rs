mod desktop;
pub mod locations;
pub mod prayer;
pub mod settings;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Single-instance must be the first plugin so a second launch exits
        // before it can open the settings store.
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            desktop::show_main_window(app);
        }))
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
            if let Err(error) = desktop::setup(app) {
                // Without a tray there is no way to restore or quit a hidden
                // window, so keep the normal close-to-exit behavior.
                eprintln!("system tray unavailable: {error}");
            }

            Ok(())
        })
        .on_window_event(desktop::on_window_event)
        .invoke_handler(tauri::generate_handler![
            prayer::commands::get_prayer_times,
            locations::commands::search_cities,
            locations::commands::list_timezones,
            settings::commands::get_settings,
            settings::commands::save_settings,
            settings::commands::reset_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
