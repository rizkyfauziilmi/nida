//! Serializable errors returned to the frontend.

use std::fmt;

use serde::Serialize;

/// Stable error codes the UI can branch on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum LocationErrorCode {
    /// The bundled dataset could not be parsed. This is a programming error,
    /// not something the user can fix.
    Dataset,
    /// A coordinate argument is outside the valid latitude/longitude range.
    InvalidCoordinates,
}

/// Error payload for the location commands.
#[derive(Debug, Clone, Serialize)]
pub struct LocationError {
    pub code: LocationErrorCode,
    pub message: String,
}

impl LocationError {
    pub fn new(code: LocationErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }

    pub(crate) fn dataset(message: impl Into<String>) -> Self {
        Self::new(LocationErrorCode::Dataset, message)
    }

    pub(crate) fn invalid_coordinates(message: impl Into<String>) -> Self {
        Self::new(LocationErrorCode::InvalidCoordinates, message)
    }
}

impl fmt::Display for LocationError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{:?}: {}", self.code, self.message)
    }
}

impl std::error::Error for LocationError {}
