//! Offline qibla direction.
//!
//! - [`model`] holds the serializable IPC types.
//! - [`engine`] performs the great-circle bearing calculation.
//! - [`commands`] exposes it through a thin Tauri command.
//!
//! The calculation is pure: it uses the saved coordinates and a fixed Kaaba
//! position, never the system clock or the network.

pub(crate) mod commands;
mod engine;
mod error;
mod model;

pub use engine::calculate;
pub use error::{QiblaError, QiblaErrorCode};
pub use model::{QiblaRequest, QiblaResponse};
