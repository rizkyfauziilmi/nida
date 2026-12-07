//! Persisted settings: location, calculation preferences, and recovery.
//!
//! - [`model`] holds the serializable IPC types.
//! - [`validate`] enforces the ranges the prayer engine needs.
//! - [`storage`] reads and writes the store plugin behind a testable backend.
//! - [`commands`] exposes async Tauri wrappers.

pub(crate) mod commands;
mod error;
mod model;
mod storage;
mod validate;

pub use error::{SettingsError, SettingsErrorCode};
pub use model::{AppSettings, CalculationPreferences, LocationSelection};
