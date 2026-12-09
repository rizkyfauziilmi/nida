use std::{
    collections::VecDeque,
    fs::{self, OpenOptions},
    io::{BufRead, BufReader, Write},
    path::{Path, PathBuf},
    sync::{
        Mutex,
        atomic::{AtomicU64, Ordering},
    },
};

use chrono::Utc;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager};

use super::model::{LogEntry, LogLevel, LogSource};

const MAX_ENTRIES: usize = 5_000;
const MAX_FILE_BYTES: usize = 2 * 1024 * 1024;
const MAX_MESSAGE_CHARS: usize = 2_000;
const MAX_DETAIL_CHARS: usize = 4_000;
const LOG_EVENT: &str = "nida://log";
static NEXT_ID: AtomicU64 = AtomicU64::new(1);

#[derive(Default)]
struct LogBuffer {
    entries: VecDeque<LogEntry>,
    encoded_bytes: usize,
}

pub struct LogState {
    buffer: Mutex<LogBuffer>,
    path: Option<PathBuf>,
}

impl LogState {
    pub fn initialize<R: tauri::Runtime>(app: &AppHandle<R>) -> Self {
        let path = app
            .path()
            .app_log_dir()
            .ok()
            .map(|directory| directory.join("nida.log.jsonl"));
        let mut entries = VecDeque::new();

        if let Some(path) = path.as_deref()
            && let Ok(metadata) = fs::metadata(path)
            && metadata.len() <= MAX_FILE_BYTES as u64
            && let Ok(file) = OpenOptions::new().read(true).open(path)
        {
            for line in BufReader::new(file).lines().take(MAX_ENTRIES * 2) {
                let Ok(line) = line else { break };
                if let Ok(mut entry) = serde_json::from_str::<LogEntry>(&line) {
                    normalize_entry(&mut entry);
                    NEXT_ID.fetch_max(entry.id.saturating_add(1), Ordering::Relaxed);
                    entries.push_back(entry);
                }
            }
        }

        let encoded_bytes = entries.iter().map(entry_size).sum();
        let mut buffer = LogBuffer {
            entries,
            encoded_bytes,
        };
        trim_entries(&mut buffer);
        if let Some(path) = path.as_deref() {
            let _ = write_compacted(path, &buffer.entries);
        }
        Self {
            buffer: Mutex::new(buffer),
            path,
        }
    }

    /// Oldest entry first. The UI shows the newest entry at the bottom.
    pub fn list(&self) -> Vec<LogEntry> {
        self.buffer
            .lock()
            .map(|buffer| buffer.entries.iter().cloned().collect())
            .unwrap_or_default()
    }

    pub fn record(
        &self,
        level: LogLevel,
        source: LogSource,
        message: &str,
        detail: Option<Value>,
    ) -> LogEntry {
        let mut entry = LogEntry {
            id: NEXT_ID.fetch_add(1, Ordering::Relaxed),
            timestamp: Utc::now().to_rfc3339(),
            level,
            source,
            message: message.to_string(),
            detail,
        };
        normalize_entry(&mut entry);

        let mut buffer = self
            .buffer
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        let previous_len = buffer.entries.len();
        buffer.encoded_bytes += entry_size(&entry);
        buffer.entries.push_back(entry.clone());
        trim_entries(&mut buffer);
        let compact = buffer.entries.len() == previous_len;
        let _ = persist(&self.path, &buffer.entries, &entry, compact);
        entry
    }

    pub fn clear(&self) -> Result<(), String> {
        let mut buffer = self
            .buffer
            .lock()
            .map_err(|_| "Log storage is unavailable".to_string())?;
        if let Some(path) = self.path.as_deref() {
            match fs::remove_file(path) {
                Ok(()) => {}
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
                Err(error) => return Err(format!("Could not clear logs: {error}")),
            }
        }
        buffer.entries.clear();
        buffer.encoded_bytes = 0;
        Ok(())
    }
}

pub fn record<R: tauri::Runtime>(
    app: &AppHandle<R>,
    level: LogLevel,
    source: LogSource,
    message: &str,
    detail: Option<Value>,
) {
    if let Some(state) = app.try_state::<LogState>() {
        let entry = state.record(level, source, message, detail);
        let _ = app.emit(LOG_EVENT, &entry);
    }
}

fn normalize_entry(entry: &mut LogEntry) {
    entry.message = sanitize(&entry.message, MAX_MESSAGE_CHARS);
    let Some(detail) = entry.detail.as_mut() else {
        return;
    };
    sanitize_value(detail);
    if !detail.is_object() {
        let value = std::mem::take(detail);
        *detail = serde_json::json!({ "text": value });
    }
    if let Ok(serialized) = serde_json::to_string(detail)
        && serialized.chars().count() > MAX_DETAIL_CHARS
    {
        *detail = serde_json::json!({
            "truncated": true,
            "preview": sanitize(&serialized, MAX_DETAIL_CHARS),
        });
    }
}

fn sanitize_value(value: &mut Value) {
    match value {
        Value::String(text) => *text = sanitize(text, MAX_DETAIL_CHARS),
        Value::Array(items) => items.iter_mut().for_each(sanitize_value),
        Value::Object(map) => map.values_mut().for_each(sanitize_value),
        _ => {}
    }
}

fn sanitize(value: &str, max_chars: usize) -> String {
    let mut value = value.to_string();
    for home in [
        std::env::var("HOME").ok(),
        std::env::var("USERPROFILE").ok(),
        std::env::var("APPDATA").ok(),
        std::env::var("LOCALAPPDATA").ok(),
        std::env::var("TEMP").ok(),
        std::env::var("XDG_CONFIG_HOME").ok(),
        std::env::var("XDG_DATA_HOME").ok(),
    ]
    .into_iter()
    .flatten()
    .filter(|home| !home.is_empty())
    {
        value = value.replace(&home, "~");
    }
    value
        .chars()
        .filter(|character| !character.is_control() || matches!(character, '\n' | '\t'))
        .take(max_chars)
        .collect()
}

fn trim_entries(buffer: &mut LogBuffer) {
    while buffer.entries.len() > MAX_ENTRIES || buffer.encoded_bytes > MAX_FILE_BYTES {
        if let Some(entry) = buffer.entries.pop_front() {
            buffer.encoded_bytes = buffer.encoded_bytes.saturating_sub(entry_size(&entry));
        }
    }
}

fn entry_size(entry: &LogEntry) -> usize {
    serde_json::to_vec(entry).map_or(0, |line| line.len() + 1)
}

fn persist(
    path: &Option<PathBuf>,
    entries: &VecDeque<LogEntry>,
    latest: &LogEntry,
    compact: bool,
) -> Result<(), String> {
    let Some(path) = path.as_deref() else {
        return Ok(());
    };
    let parent = path
        .parent()
        .ok_or_else(|| "Log path has no parent".to_string())?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;

    if !compact
        && entries.back().is_some_and(|entry| entry.id == latest.id)
        && entries.len() <= MAX_ENTRIES
    {
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(path)
            .map_err(|error| error.to_string())?;
        serde_json::to_writer(&mut file, latest).map_err(|error| error.to_string())?;
        file.write_all(b"\n").map_err(|error| error.to_string())?;
        return Ok(());
    }

    write_compacted(path, entries)
}

fn write_compacted(path: &Path, entries: &VecDeque<LogEntry>) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    let temporary = path.with_extension("jsonl.tmp");
    let mut file = fs::File::create(&temporary).map_err(|error| error.to_string())?;
    for entry in entries {
        serde_json::to_writer(&mut file, entry).map_err(|error| error.to_string())?;
        file.write_all(b"\n").map_err(|error| error.to_string())?;
    }
    file.sync_all().map_err(|error| error.to_string())?;
    fs::rename(temporary, path).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::{
        LogBuffer, MAX_ENTRIES, MAX_FILE_BYTES, MAX_MESSAGE_CHARS, Ordering, entry_size,
        normalize_entry, sanitize, trim_entries,
    };
    use crate::logs::model::{LogEntry, LogLevel, LogSource};

    fn entry(id: u64, message: String) -> LogEntry {
        LogEntry {
            id,
            timestamp: "2026-01-01T00:00:00Z".to_string(),
            level: LogLevel::Info,
            source: LogSource::App,
            message,
            detail: None,
        }
    }

    #[test]
    fn bounds_entries_and_file_size() {
        let mut buffer = LogBuffer::default();
        for id in 0..MAX_ENTRIES + 20 {
            let entry = entry(id as u64, "x".to_string());
            buffer.encoded_bytes += entry_size(&entry);
            buffer.entries.push_back(entry);
        }
        trim_entries(&mut buffer);
        assert_eq!(buffer.entries.len(), MAX_ENTRIES);
        assert!(buffer.encoded_bytes <= MAX_FILE_BYTES);

        let entry = entry(999, "x".repeat(MAX_MESSAGE_CHARS));
        buffer.encoded_bytes += entry_size(&entry);
        buffer.entries.push_back(entry);
        trim_entries(&mut buffer);
        assert!(buffer.encoded_bytes <= MAX_FILE_BYTES);
    }

    #[test]
    fn persisted_history_stays_bounded_and_clear_removes_file() {
        use std::sync::Mutex;

        use super::LogState;

        let path = std::env::temp_dir().join(format!(
            "nida-logs-{}-{}.jsonl",
            std::process::id(),
            super::NEXT_ID.fetch_add(1, Ordering::Relaxed),
        ));
        let state = LogState {
            buffer: Mutex::new(LogBuffer::default()),
            path: Some(path.clone()),
        };

        for _ in 0..MAX_ENTRIES + 3 {
            state.record(LogLevel::Info, LogSource::App, "started", None);
        }

        let lines = std::fs::read_to_string(&path).unwrap();
        assert_eq!(lines.lines().count(), MAX_ENTRIES);
        assert_eq!(state.list().len(), MAX_ENTRIES);
        state.clear().unwrap();
        assert!(!path.exists());
    }

    #[test]
    fn debug_entries_are_recorded_by_default() {
        use std::sync::Mutex;

        use super::LogState;

        let state = LogState {
            buffer: Mutex::new(LogBuffer::default()),
            path: None,
        };
        state.record(LogLevel::Debug, LogSource::App, "debug event", None);
        assert_eq!(state.list()[0].message, "debug event");
    }

    #[test]
    fn sanitizes_controls_and_limits_text() {
        assert_eq!(sanitize("line\u{7} one", 20), "line one");
        assert_eq!(sanitize(&"x".repeat(10), 4), "xxxx");
        let mut entry = entry(1, "x".repeat(MAX_MESSAGE_CHARS + 10));
        normalize_entry(&mut entry);
        assert_eq!(entry.message.chars().count(), MAX_MESSAGE_CHARS);
    }

    #[test]
    fn detail_stays_a_sanitized_object() {
        use serde_json::json;

        let mut nested = entry(1, "nested".to_string());
        nested.detail = Some(json!({
            "latitude": -6.2,
            "nested": [{ "text": "line\u{7} one" }],
        }));
        normalize_entry(&mut nested);
        let detail = nested.detail.unwrap();
        assert_eq!(detail["latitude"], -6.2);
        assert_eq!(detail["nested"][0]["text"], "line one");

        let mut scalar = entry(2, "scalar".to_string());
        scalar.detail = Some(json!("plain detail"));
        normalize_entry(&mut scalar);
        assert_eq!(scalar.detail.unwrap(), json!({ "text": "plain detail" }));
    }

    #[test]
    fn list_keeps_oldest_first_so_newest_renders_at_the_bottom() {
        use std::sync::Mutex;

        use super::LogState;

        let state = LogState {
            buffer: Mutex::new(LogBuffer::default()),
            path: None,
        };
        state.record(LogLevel::Info, LogSource::App, "first", None);
        state.record(LogLevel::Info, LogSource::App, "second", None);

        let messages: Vec<String> = state
            .list()
            .into_iter()
            .map(|entry| entry.message)
            .collect();
        assert_eq!(messages, ["first", "second"]);
    }
}
