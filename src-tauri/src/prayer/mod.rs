//! Offline prayer-time engine.
//!
//! The domain logic is split into four modules:
//!
//! - [`model`] holds the serializable IPC types.
//! - [`config`] validates input and maps it to engine parameters.
//! - [`engine`] performs the calculation and builds the response.
//! - [`commands`] exposes it through a thin Tauri command.
//!
//! The underlying calculation crate is an implementation detail and must not
//! leak into the IPC schema.

pub(crate) mod commands;
pub(crate) mod config;
mod engine;
mod error;
mod model;

pub use config::PrayerTimesRequest;
pub use engine::calculate;
pub use error::{CommandError, ErrorCode};
pub use model::{
    Adjustments, CalculationMethod, CustomAngles, HighLatitudeRule, Madhab, PolarEstimation,
    Prayer, PrayerTime, PrayerTimesResponse, Rounding, TimeStatus,
};
