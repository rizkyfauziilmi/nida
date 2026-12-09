//! Serializable errors returned to the frontend.

use std::fmt;

use serde::Serialize;

/// Stable error codes the UI can branch on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum QiblaErrorCode {
    InvalidCoordinates,
}

/// Error payload for `get_qibla_direction`.
#[derive(Debug, Clone, Serialize)]
pub struct QiblaError {
    pub code: QiblaErrorCode,
    pub message: String,
}

impl QiblaError {
    pub fn new(code: QiblaErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

impl fmt::Display for QiblaError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{:?}: {}", self.code, self.message)
    }
}

impl std::error::Error for QiblaError {}
