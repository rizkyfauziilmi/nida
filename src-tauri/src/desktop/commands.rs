//! Launch-at-login commands.
//!
//! The operating system is the source of truth: the toggle asks the plugin
//! every time instead of keeping a duplicate copy in `AppSettings`.

use tauri::AppHandle;
use tauri_plugin_autostart::ManagerExt;

use super::error::DesktopError;

#[tauri::command]
pub fn get_launch_at_login(app: AppHandle) -> Result<bool, DesktopError> {
    app.autolaunch()
        .is_enabled()
        .map_err(|error| DesktopError::autostart(error.to_string()))
}

/// Enable or disable autostart and return the state the OS actually reports.
#[tauri::command]
pub fn set_launch_at_login(app: AppHandle, enabled: bool) -> Result<bool, DesktopError> {
    let autolaunch = app.autolaunch();

    if enabled {
        autolaunch.enable()
    } else {
        autolaunch.disable()
    }
    .map_err(|error| DesktopError::autostart(error.to_string()))?;

    autolaunch
        .is_enabled()
        .map_err(|error| DesktopError::autostart(error.to_string()))
}
