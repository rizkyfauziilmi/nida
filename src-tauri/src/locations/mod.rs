//! Offline city search for onboarding.
//!
//! The city list is bundled at compile time with [`include_str!`], parsed once
//! on first use, and searched in memory. No network, filesystem, or database
//! access happens at runtime.

pub(crate) mod commands;
mod dataset;
mod error;
mod model;
mod search;

pub use error::{LocationError, LocationErrorCode};
pub use model::{City, CitySearchResult, NearbyCity};
