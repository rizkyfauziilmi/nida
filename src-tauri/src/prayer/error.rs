//! Serializable errors returned to the frontend.

use std::fmt;

use serde::Serialize;

/// Stable error codes the UI can branch on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorCode {
    InvalidCoordinates,
    InvalidDate,
    InvalidTimezone,
    InvalidAdjustment,
    InvalidCustomAngles,
    UnexpectedCustomAngles,
    InvalidHighLatitudeRule,
    PolarUnresolved,
    AsrUnreachable,
    CalculationFailed,
}

/// Error payload for `get_prayer_times`.
#[derive(Debug, Clone, Serialize)]
pub struct CommandError {
    pub code: ErrorCode,
    pub message: String,
}

impl CommandError {
    pub fn new(code: ErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

impl fmt::Display for CommandError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{:?}: {}", self.code, self.message)
    }
}

impl std::error::Error for CommandError {}
