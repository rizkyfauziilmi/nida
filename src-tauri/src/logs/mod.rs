//! Bounded, local-only application logs and issue-report links.

pub mod commands;
mod model;
mod report;
mod store;

pub use model::{LogLevel, LogSource};
pub use store::{LogState, record};

use tauri::{App, Manager};

pub fn initialize<R: tauri::Runtime>(app: &App<R>) {
    let _ = app.manage(LogState::initialize(app.handle()));
    record(
        app.handle(),
        LogLevel::Info,
        LogSource::App,
        "Application started",
        Some(serde_json::json!({
            "version": env!("CARGO_PKG_VERSION"),
            "os": std::env::consts::OS,
            "arch": std::env::consts::ARCH,
        })),
    );
}
