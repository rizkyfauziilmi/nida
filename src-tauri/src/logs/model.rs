use serde::{Deserialize, Deserializer, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum LogLevel {
    Debug,
    Info,
    Warn,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum LogSource {
    App,
    Prayer,
    Qibla,
    Locations,
    Settings,
    Desktop,
    Audio,
    Notifications,
    Ui,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    pub id: u64,
    pub timestamp: String,
    pub level: LogLevel,
    pub source: LogSource,
    pub message: String,
    #[serde(default, deserialize_with = "deserialize_detail")]
    pub detail: Option<serde_json::Value>,
}

/// Older log files stored details as plain strings. Wrap them so existing
/// history still loads after the move to structured details.
fn deserialize_detail<'de, D>(deserializer: D) -> Result<Option<serde_json::Value>, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Option::<serde_json::Value>::deserialize(deserializer)?;
    Ok(value.map(|value| {
        if value.is_object() {
            value
        } else {
            serde_json::json!({ "text": value })
        }
    }))
}

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum IssueKind {
    Bug,
    Feature,
}

#[cfg(test)]
mod tests {
    use super::{IssueKind, LogEntry, LogLevel, LogSource};

    #[test]
    fn ipc_values_use_stable_names() {
        assert_eq!(serde_json::to_string(&LogLevel::Warn).unwrap(), "\"warn\"");
        assert_eq!(
            serde_json::to_string(&LogSource::Notifications).unwrap(),
            "\"notifications\""
        );
        assert!(serde_json::from_str::<IssueKind>("\"feature\"").is_ok());

        let entry = LogEntry {
            id: 1,
            timestamp: "2026-01-01T00:00:00Z".to_string(),
            level: LogLevel::Info,
            source: LogSource::App,
            message: "started".to_string(),
            detail: None,
        };
        let value = serde_json::to_value(entry).unwrap();
        assert_eq!(value["timestamp"], "2026-01-01T00:00:00Z");
        assert_eq!(value["source"], "app");
    }

    #[test]
    fn legacy_string_details_load_as_objects() {
        let entry: LogEntry = serde_json::from_str(
            r#"{
                "id": 1,
                "timestamp": "2026-01-01T00:00:00Z",
                "level": "info",
                "source": "app",
                "message": "started",
                "detail": "version=1 os=linux"
            }"#,
        )
        .expect("legacy entry must load");

        assert_eq!(
            entry.detail,
            Some(serde_json::json!({ "text": "version=1 os=linux" }))
        );
    }
}
