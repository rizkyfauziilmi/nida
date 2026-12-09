use serde_json::Value;
use tauri::{AppHandle, Manager, Url};
use tauri_plugin_opener::OpenerExt;

use super::{
    model::{IssueKind, LogEntry},
    store::LogState,
};

const ISSUE_URL: &str = "https://github.com/rizkyfauziilmi/nida/issues/new";
const BUG_TEMPLATE: &str = "bug_report.yml";
const FEATURE_TEMPLATE: &str = "feature_request.yml";
/// GitHub returns HTTP 414 above its undocumented server limit (practical
/// reports put it near 8 KiB). Stay below it so the issue form opens with
/// prefilled fields.
const MAX_URL_BYTES: usize = 6_000;
const MAX_ISSUE_LOGS: usize = 100;
/// Room kept free for the omission marker and encoding growth.
const MARKER_RESERVE: usize = 120;
const OMITTED_MARKER: &str = "… older entries omitted …";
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

/// Builds an issue-form URL with the newest log entries that fit.
pub fn build_issue_url(
    kind: IssueKind,
    logs: &[LogEntry],
    include_logs: bool,
) -> Result<Url, String> {
    let template = match kind {
        IssueKind::Bug => BUG_TEMPLATE,
        IssueKind::Feature => FEATURE_TEMPLATE,
    };
    let mut fields = vec![
        ("version", env!("CARGO_PKG_VERSION").to_string()),
        (
            "os",
            format!("{}/{}", std::env::consts::OS, std::env::consts::ARCH),
        ),
    ];

    if matches!(kind, IssueKind::Bug) && include_logs {
        let excerpt = issue_logs(logs, template, &fields)?;
        if !excerpt.is_empty() {
            fields.push(("logs", excerpt));
        }
    }

    issue_url(template, &fields)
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
            Some(serde_json::json!({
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
        Some(serde_json::json!({
            "kind": kind_name(kind),
            "includeLogs": include_logs,
            "urlBytes": url.as_str().len(),
        })),
    );
    Ok(())
}

fn issue_url(template: &str, fields: &[(&str, String)]) -> Result<Url, String> {
    let mut url = Url::parse(ISSUE_URL).map_err(|error| error.to_string())?;
    let mut pairs = url.query_pairs_mut();
    pairs.append_pair("template", template);
    for (key, value) in fields {
        pairs.append_pair(key, value);
    }
    drop(pairs);
    Ok(url)
}

/// Keeps the newest entries that fit in the URL, adding older ones while space
/// remains. A single oversized entry is shortened instead of dropped.
fn issue_logs(
    logs: &[LogEntry],
    template: &str,
    base: &[(&str, String)],
) -> Result<String, String> {
    let recent: Vec<&LogEntry> = logs.iter().rev().take(MAX_ISSUE_LOGS).collect();
    let mut selected: Vec<String> = Vec::new();

    for entry in &recent {
        selected.push(format_entry(entry));
        let text = selected.join("\n");
        if !fits(template, base, &text, MARKER_RESERVE)? {
            selected.pop();
            break;
        }
    }

    if selected.is_empty()
        && let Some(entry) = recent.first()
    {
        let line = format_entry(entry);
        selected.push(truncate_to_fit(template, base, &line)?);
    }

    // Selection runs newest first; the form reads oldest to newest.
    selected.reverse();
    let mut text = selected.join("\n");

    if logs.len() > selected.len() {
        let marked = format!("{text}\n{OMITTED_MARKER}");
        if fits(template, base, &marked, 0)? {
            text = marked;
        }
    }

    Ok(text)
}

fn format_entry(entry: &LogEntry) -> String {
    let entry = censor_for_issue(entry);
    let detail = entry
        .detail
        .as_ref()
        .map(|detail| format!(" | {detail}"))
        .unwrap_or_default();
    format!(
        "{} {} [{}] {}{detail}",
        entry.timestamp,
        level_name(entry.level),
        source_name(entry.source),
        entry.message,
    )
}

fn fits(
    template: &str,
    base: &[(&str, String)],
    logs: &str,
    reserve: usize,
) -> Result<bool, String> {
    let mut fields = base.to_vec();
    fields.push(("logs", logs.to_string()));
    let url = issue_url(template, &fields)?;
    Ok(url.as_str().len() + reserve <= MAX_URL_BYTES)
}

fn truncate_to_fit(template: &str, base: &[(&str, String)], line: &str) -> Result<String, String> {
    let mut low = 0;
    let mut high = line.chars().count();
    while low < high {
        let mid = (low + high).div_ceil(2);
        if fits(template, base, &truncate(line, mid), MARKER_RESERVE)? {
            low = mid;
        } else {
            high = mid - 1;
        }
    }
    Ok(truncate(line, low))
}

fn truncate(value: &str, max_chars: usize) -> String {
    if value.chars().count() <= max_chars {
        return value.to_string();
    }
    if max_chars == 0 {
        return String::new();
    }
    format!("{}…", value.chars().take(max_chars - 1).collect::<String>())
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

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tauri::Url;

    use super::{MAX_ISSUE_LOGS, MAX_URL_BYTES, OMITTED_MARKER, build_issue_url, censor_for_issue};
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

    fn logs_field(url: &Url) -> String {
        parameters(url).remove("logs").unwrap_or_default()
    }

    #[test]
    fn bug_report_prefills_the_issue_form() {
        let url = build_issue_url(IssueKind::Bug, &[entry()], true).unwrap();
        let parameters = parameters(&url);

        assert_eq!(
            parameters.get("template").map(String::as_str),
            Some("bug_report.yml")
        );
        assert_eq!(
            parameters.get("version").map(String::as_str),
            Some(env!("CARGO_PKG_VERSION"))
        );
        assert!(!parameters.contains_key("body"));
        assert!(!parameters.contains_key("title"));
        assert!(parameters["logs"].contains("failure & detail"));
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
        let logs = logs_field(&url);

        assert!(!logs.contains("-6.2"));
        assert!(!logs.contains("106.8"));
        assert!(!logs.contains("Jakarta"));
        assert!(!logs.contains("Asia/"));
        assert!(!logs.contains("1642911"));
        assert!(logs.contains("\"latitude\":\"****\""));
        assert!(logs.contains("\"label\":\"****\""));
        assert!(logs.contains("Hanafi"));
        assert!(logs.contains("shafi"));
        assert!(logs.contains("295.2"));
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
        let logs = logs_field(&url);

        assert!(!logs.contains("Jakarta"));
        assert!(!logs.contains("Asia/"));
        assert!(logs.contains("\"city\":\"****\""));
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
        let parameters = parameters(&url);

        assert!(!parameters.contains_key("logs"));
        assert_eq!(
            parameters.get("template").map(String::as_str),
            Some("bug_report.yml")
        );
    }

    #[test]
    fn keeps_newest_entries_that_fit_and_marks_the_rest_as_omitted() {
        let logs: Vec<LogEntry> = (0..MAX_ISSUE_LOGS + 1)
            .map(|index| {
                let mut entry = entry();
                entry.message = format!("entry-{index:03} {}", "x".repeat(80));
                entry
            })
            .collect();

        let url = build_issue_url(IssueKind::Bug, &logs, true).unwrap();
        let logs = logs_field(&url);

        assert!(url.as_str().len() <= MAX_URL_BYTES);
        assert!(logs.contains(&format!("entry-{MAX_ISSUE_LOGS:03}")));
        assert!(!logs.contains("entry-001"));
        assert!(logs.contains(OMITTED_MARKER));
    }

    #[test]
    fn single_oversized_entry_is_truncated_instead_of_dropped() {
        let mut huge = entry();
        huge.message = "x".repeat(2_000);
        huge.detail = Some(json!({ "stack": "y".repeat(4_000) }));

        let url = build_issue_url(IssueKind::Bug, &[huge], true).unwrap();
        let logs = logs_field(&url);

        assert!(url.as_str().len() <= MAX_URL_BYTES);
        assert!(logs.starts_with("2026-01-01T00:00:00Z ERROR [ui] xxx"));
    }

    #[test]
    fn bug_report_url_stays_bounded_with_multibyte_logs() {
        let mut long_entry = entry();
        long_entry.message = "🧪".repeat(2_000);
        let url = build_issue_url(IssueKind::Bug, &[long_entry], true).unwrap();
        assert!(url.as_str().len() <= MAX_URL_BYTES);
    }

    #[test]
    fn feature_request_prefills_the_form_without_logs() {
        let logs = vec![entry(); 500];
        let url = build_issue_url(IssueKind::Feature, &logs, false).unwrap();
        let parameters = parameters(&url);

        assert_eq!(
            parameters.get("template").map(String::as_str),
            Some("feature_request.yml")
        );
        assert_eq!(
            parameters.get("version").map(String::as_str),
            Some(env!("CARGO_PKG_VERSION"))
        );
        assert!(!parameters.contains_key("logs"));
        assert!(!parameters.contains_key("body"));
        assert!(!parameters.contains_key("title"));
    }
}
