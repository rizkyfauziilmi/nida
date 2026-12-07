//! Errors returned by the desktop lifecycle commands.

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum DesktopErrorCode {
    Autostart,
    Audio,
    InvalidAudioVolume,
}

/// Typed error for the frontend. The OS message is passed through because it
/// is the only useful detail when a login item cannot be registered.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopError {
    pub code: DesktopErrorCode,
    pub message: String,
}

impl DesktopError {
    pub fn autostart(message: impl Into<String>) -> Self {
        Self {
            code: DesktopErrorCode::Autostart,
            message: message.into(),
        }
    }

    pub fn audio(message: impl Into<String>) -> Self {
        Self {
            code: DesktopErrorCode::Audio,
            message: message.into(),
        }
    }

    pub fn invalid_audio_volume() -> Self {
        Self {
            code: DesktopErrorCode::InvalidAudioVolume,
            message: "Adhan volume must be between 0 and 100".to_string(),
        }
    }
}
