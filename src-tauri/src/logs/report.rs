use serde_json::{Value, json};
use tauri::{AppHandle, Manager, Url};
use tauri_plugin_opener::OpenerExt;

use super::{
    model::{IssueKind, LogEntry},
    store::LogState,
};

const ISSUE_URL: &str = "https://github.com/rizkyfauziilmi/nida/issues/new";
const MAX_BODY_CHARS: usize = 6_000;
const MAX_URL_BYTES: usize = 10_000;
const MAX_ISSUE_LOGS: usize = 100;
const MASK: &str = "****";

/// Keys that reveal the user's location or settings source. The rest of the
/// structured detail stays readable so reports remain useful.
const SENSITIVE_KEYS: &[&str] = &[
    "latitude",
    "longitude",
    "label",
    "city",
    "cityid",
    "timezone",
    "accuracy",
    "query",
    "referencelatitude",
    "coordinates",
];

pub fn build_issue_url(
    kind: IssueKind,
    logs: &[LogEntry],
    include_logs: bool,
) -> Result<Url, String> {
    let (title, body) = match kind {
        IssueKind::Bug => ("[Bug] ", bug_body(logs, include_logs)),
        IssueKind::Feature => ("[Feature] ", feature_body()),
    };
    let mut max_chars = MAX_BODY_CHARS;
    for _ in 0..50 {
        let body = truncate(&body, max_chars);
        let mut url = Url::parse(ISSUE_URL).map_err(|error| error.to_string())?;
        url.query_pairs_mut()
            .append_pair("title", title)
            .append_pair("body", &body);
        if url.as_str().len() <= MAX_URL_BYTES || max_chars == 0 {
            return Ok(url);
        }
        max_chars = max_chars.saturating_sub(250);
    }
    let body = truncate(&body, 0);
    let mut url = Url::parse(ISSUE_URL).map_err(|error| error.to_string())?;
    url.query_pairs_mut()
        .append_pair("title", title)
        .append_pair("body", &body);
    Ok(url)
}

pub async fn open_issue(app: AppHandle, kind: IssueKind, include_logs: bool) -> Result<(), String> {
    let logs = app.state::<LogState>().list();
    let url = build_issue_url(kind, &logs, include_logs)?;
    if let Err(error) = app.opener().open_url(url.as_str(), None::<&str>) {
        let message = format!("Could not open GitHub: {error}");
        crate::logs::record(
            &app,
            crate::logs::LogLevel::Error,
            crate::logs::LogSource::App,
            "GitHub issue could not be opened",
            Some(json!({
                "kind": kind_name(kind),
                "includeLogs": include_logs,
                "error": message,
            })),
        );
        return Err(message);
    }
    crate::logs::record(
        &app,
        crate::logs::LogLevel::Info,
        crate::logs::LogSource::App,
        "GitHub issue draft opened",
        Some(json!({
            "kind": kind_name(kind),
            "includeLogs": include_logs,
            "logCount": logs.len(),
        })),
    );
    Ok(())
}

fn bug_body(logs: &[LogEntry], include_logs: bool) -> String {
    let mut body = format!(
        "### What happened?\n\n\n### Expected behavior\n\n\n### Steps to reproduce\n\n1. \n\n### Environment\n- Nida: {}\n- OS/architecture: {}/{}",
        env!("CARGO_PKG_VERSION"),
        std::env::consts::OS,
        std::env::consts::ARCH,
    );
    if !include_logs {
        return body;
    }

    body.push_str(
        "\n\n<details>\n<summary>Diagnostics (review before submitting)</summary>\n\n```log\n",
    );
    let mut excerpt: Vec<&LogEntry> = logs.iter().rev().take(MAX_ISSUE_LOGS).collect();
    excerpt.reverse();
    for entry in excerpt {
        let entry = censor_for_issue(entry);
        let detail = entry
            .detail
            .as_ref()
            .map(|detail| format!(" | {detail}"))
            .unwrap_or_default();
        let line = format!(
            "{} {} [{}] {}{detail}\n",
            entry.timestamp,
            level_name(entry.level),
            source_name(entry.source),
            entry.message,
        );
        if body.chars().count() + line.chars().count() > MAX_BODY_CHARS - 80 {
            body.push_str("… log excerpt truncated …\n");
            break;
        }
        body.push_str(&line);
    }
    body.push_str("```\n\n</details>");
    body
}

fn censor_for_issue(entry: &LogEntry) -> LogEntry {
    let mut censored = entry.clone();
    if let Some(detail) = censored.detail.as_mut() {
        censor_value(detail);
    }
    censored
}

fn censor_value(value: &mut Value) {
    match value {
        Value::Object(map) => {
            for (key, value) in map {
                if is_sensitive_key(key) {
                    *value = Value::String(MASK.to_string());
                } else {
                    censor_value(value);
                }
            }
        }
        Value::Array(items) => items.iter_mut().for_each(censor_value),
        _ => {}
    }
}

fn is_sensitive_key(key: &str) -> bool {
    let normalized: String = key
        .chars()
        .filter(|character| *character != '_' && *character != '-')
        .flat_map(char::to_lowercase)
        .collect();
    SENSITIVE_KEYS.contains(&normalized.as_str())
}

fn kind_name(kind: IssueKind) -> &'static str {
    match kind {
        IssueKind::Bug => "bug",
        IssueKind::Feature => "feature",
    }
}

fn feature_body() -> String {
    format!(
        "### What problem would this solve?\n\n\n### Proposed solution\n\n\n### Alternatives considered\n\n\n### Offline and privacy impact\n\n\n### Environment\n- Nida: {}\n- OS/architecture: {}/{}",
        env!("CARGO_PKG_VERSION"),
        std::env::consts::OS,
        std::env::consts::ARCH,
    )
}

fn level_name(level: super::model::LogLevel) -> &'static str {
    match level {
        super::model::LogLevel::Debug => "DEBUG",
        super::model::LogLevel::Info => "INFO",
        super::model::LogLevel::Warn => "WARN",
        super::model::LogLevel::Error => "ERROR",
    }
}

fn source_name(source: super::model::LogSource) -> &'static str {
    match source {
        super::model::LogSource::App => "app",
        super::model::LogSource::Prayer => "prayer",
        super::model::LogSource::Qibla => "qibla",
        super::model::LogSource::Locations => "locations",
        super::model::LogSource::Settings => "settings",
        super::model::LogSource::Desktop => "desktop",
        super::model::LogSource::Audio => "audio",
        super::model::LogSource::Notifications => "notifications",
        super::model::LogSource::Ui => "ui",
    }
}

fn truncate(value: &str, max_chars: usize) -> String {
    if max_chars == 0 {
        return String::new();
    }
    if value.chars().count() <= max_chars {
        return value.to_string();
    }
    format!("{}…", value.chars().take(max_chars - 1).collect::<String>())
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tauri::Url;

    use super::{MAX_BODY_CHARS, MAX_ISSUE_LOGS, build_issue_url, censor_for_issue};
    use crate::logs::model::{IssueKind, LogEntry, LogLevel, LogSource};

    fn entry() -> LogEntry {
        LogEntry {
            id: 1,
            timestamp: "2026-01-01T00:00:00Z".to_string(),
            level: LogLevel::Error,
            source: LogSource::Ui,
            message: "failure & detail".to_string(),
            detail: None,
        }
    }

    fn parameters(url: &Url) -> std::collections::HashMap<String, String> {
        url.query_pairs()
            .map(|(key, value)| (key.into_owned(), value.into_owned()))
            .collect()
    }

    #[test]
    fn bug_report_includes_encoded_log_excerpt_without_permission_sensitive_labels() {
        let url = build_issue_url(IssueKind::Bug, &[entry()], true).unwrap();
        let parameters = parameters(&url);
        assert_eq!(parameters.get("title").map(String::as_str), Some("[Bug] "));
        assert!(!parameters.contains_key("labels"));
        assert!(parameters["body"].contains("failure & detail"));
        assert!(parameters["body"].contains("Diagnostics"));
    }

    #[test]
    fn bug_report_masks_privacy_keys_and_keeps_diagnostics() {
        let mut location = entry();
        location.source = LogSource::Locations;
        location.message = "Device coordinates received".to_string();
        location.detail = Some(json!({
            "latitude": -6.2,
            "longitude": 106.8,
            "label": "Jakarta, Indonesia",
            "timezone": "Asia/Jakarta",
            "accuracy": 30,
            "cityId": 1_642_911,
            "calculationMethod": "Hanafi",
            "nested": { "referenceLatitude": -6.1, "madhab": "shafi" },
            "items": [{ "query": "Jakarta", "bearingDegrees": 295.2 }],
        }));

        let url = build_issue_url(IssueKind::Bug, &[location.clone()], true).unwrap();
        let body = parameters(&url).remove("body").unwrap();

        assert!(!body.contains("-6.2"));
        assert!(!body.contains("106.8"));
        assert!(!body.contains("Jakarta"));
        assert!(!body.contains("Asia/"));
        assert!(!body.contains("1642911"));
        assert!(body.contains("\"latitude\":\"****\""));
        assert!(body.contains("\"label\":\"****\""));
        assert!(body.contains("Hanafi"));
        assert!(body.contains("shafi"));
        assert!(body.contains("295.2"));
        assert!(location.detail.unwrap()["latitude"].as_f64() == Some(-6.2));
    }

    #[test]
    fn every_sensitive_key_is_masked_at_any_depth() {
        for key in [
            "latitude",
            "longitude",
            "label",
            "city",
            "cityId",
            "city_id",
            "timezone",
            "accuracy",
            "query",
            "referenceLatitude",
            "reference_latitude",
            "coordinates",
        ] {
            let mut entry = entry();
            entry.detail = Some(json!({ "outer": { key: "secret", "keep": "visible" } }));
            let censored = censor_for_issue(&entry);
            let detail = censored.detail.unwrap();
            assert_eq!(detail["outer"][key], "****", "key {key} must be masked");
            assert_eq!(detail["outer"]["keep"], "visible");
        }
    }

    #[test]
    fn nearest_city_details_mask_the_city_name() {
        let mut location = entry();
        location.source = LogSource::Locations;
        location.message = "Nearest city resolved".to_string();
        location.detail = Some(json!({
            "city": "Jakarta",
            "latitude": -6.2,
            "longitude": 106.8,
            "timezone": "Asia/Jakarta",
            "distanceKm": 2.1,
        }));

        let url = build_issue_url(IssueKind::Bug, &[location], true).unwrap();
        let body = parameters(&url).remove("body").unwrap();

        assert!(!body.contains("Jakarta"));
        assert!(!body.contains("Asia/"));
        assert!(body.contains("\"city\":\"****\""));
    }

    #[test]
    fn every_source_keeps_messages_and_masks_location_fields() {
        for source in [
            LogSource::Locations,
            LogSource::Prayer,
            LogSource::Qibla,
            LogSource::Settings,
            LogSource::Notifications,
            LogSource::Desktop,
        ] {
            let mut entry = entry();
            entry.source = source;
            entry.detail = Some(json!({ "latitude": -6.2, "method": "muslimWorldLeague" }));
            let censored = censor_for_issue(&entry);
            let detail = censored.detail.unwrap();
            assert_eq!(detail["latitude"], "****");
            assert_eq!(detail["method"], "muslimWorldLeague");
        }
    }

    #[test]
    fn bug_report_can_open_without_sharing_logs() {
        let url = build_issue_url(IssueKind::Bug, &[entry()], false).unwrap();
        let body = parameters(&url).remove("body").unwrap();
        assert!(!body.contains("failure & detail"));
        assert!(!body.contains("Diagnostics"));
    }

    #[test]
    fn bug_report_body_is_bounded_even_with_long_logs() {
        let mut long_entry = entry();
        long_entry.message = "x".repeat(2_000);
        let logs = vec![long_entry; MAX_ISSUE_LOGS];
        let url = build_issue_url(IssueKind::Bug, &logs, true).unwrap();
        let body = parameters(&url).remove("body").unwrap();
        assert!(body.chars().count() <= MAX_BODY_CHARS);
    }

    #[test]
    fn bug_report_uses_the_newest_log_entries() {
        let logs: Vec<LogEntry> = (0..MAX_ISSUE_LOGS + 1)
            .map(|index| {
                let mut entry = entry();
                entry.message = format!("entry-{index:03}");
                entry
            })
            .collect();

        let url = build_issue_url(IssueKind::Bug, &logs, true).unwrap();
        let body = parameters(&url).remove("body").unwrap();
        assert!(!body.contains("entry-000"));
        assert!(body.contains(&format!("entry-{MAX_ISSUE_LOGS:03}")));
    }

    #[test]
    fn bug_report_url_stays_bounded_with_multibyte_logs() {
        let mut long_entry = entry();
        long_entry.message = "🧪".repeat(2_000);
        let url = build_issue_url(IssueKind::Bug, &[long_entry], true).unwrap();
        assert!(url.as_str().len() <= super::MAX_URL_BYTES);
    }

    #[test]
    fn feature_request_has_no_logs_and_body_stays_bounded() {
        let logs = vec![entry(); 500];
        let url = build_issue_url(IssueKind::Feature, &logs, false).unwrap();
        let parameters = parameters(&url);
        assert_eq!(
            parameters.get("title").map(String::as_str),
            Some("[Feature] ")
        );
        assert!(!parameters.contains_key("labels"));
        assert!(parameters["body"].contains("Offline and privacy impact"));
        assert!(!parameters["body"].contains("failure & detail"));
        assert!(parameters["body"].chars().count() <= MAX_BODY_CHARS);
    }
}
