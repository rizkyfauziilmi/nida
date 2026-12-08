use tauri::{AppHandle, State};

use super::{
    model::{IssueKind, LogEntry, LogLevel, LogSource},
    report,
    store::LogState,
};

#[tauri::command]
pub fn list_logs(state: State<'_, LogState>) -> Vec<LogEntry> {
    state.list()
}

#[tauri::command]
pub fn append_log(
    app: AppHandle,
    level: LogLevel,
    source: LogSource,
    message: String,
    detail: Option<serde_json::Value>,
) {
    super::store::record(&app, level, source, &message, detail);
}

#[tauri::command]
pub fn clear_logs(state: State<'_, LogState>) -> Result<(), String> {
    state.clear()
}

#[tauri::command]
pub async fn open_issue_report(
    app: AppHandle,
    kind: IssueKind,
    include_logs: bool,
) -> Result<(), String> {
    report::open_issue(app, kind, include_logs).await
}
