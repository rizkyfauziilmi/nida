//! Serializable errors returned to the frontend.

use std::fmt;

use serde::Serialize;

/// Stable error codes the UI can branch on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum SettingsErrorCode {
    /// The settings file exists but cannot be parsed. The UI offers a reset.
    Corrupt,
    /// The settings file was written by a newer version of Nida.
    UnsupportedVersion,
    InvalidLocation,
    InvalidTimezone,
    InvalidAdjustment,
    InvalidCustomAngles,
    InvalidNotifications,
    InvalidAdhan,
    /// The store or filesystem rejected an operation.
    Storage,
}

/// Error payload for the settings commands.
#[derive(Debug, Clone, Serialize)]
pub struct SettingsError {
    pub code: SettingsErrorCode,
    pub message: String,
}

impl SettingsError {
    pub fn new(code: SettingsErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }

    pub(crate) fn corrupt(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::Corrupt, message)
    }

    pub(crate) fn unsupported_version(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::UnsupportedVersion, message)
    }

    pub(crate) fn invalid_location(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidLocation, message)
    }

    pub(crate) fn invalid_timezone(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidTimezone, message)
    }

    pub(crate) fn invalid_adjustment(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidAdjustment, message)
    }

    pub(crate) fn invalid_custom_angles(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidCustomAngles, message)
    }

    pub(crate) fn invalid_notifications(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidNotifications, message)
    }

    pub(crate) fn invalid_adhan(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::InvalidAdhan, message)
    }

    pub(crate) fn storage(message: impl Into<String>) -> Self {
        Self::new(SettingsErrorCode::Storage, message)
    }
}

impl fmt::Display for SettingsError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{:?}: {}", self.code, self.message)
    }
}

impl std::error::Error for SettingsError {}
