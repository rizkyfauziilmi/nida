import { invoke } from "@tauri-apps/api/core";

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogSource =
  | "app"
  | "prayer"
  | "qibla"
  | "locations"
  | "settings"
  | "desktop"
  | "audio"
  | "notifications"
  | "ui";
export type IssueKind = "bug" | "feature";

export type LogDetail = Record<string, unknown>;

export type LogEntry = {
  id: number;
  timestamp: string;
  level: LogLevel;
  source: LogSource;
  message: string;
  detail: LogDetail | null;
};

export function listLogs(): Promise<LogEntry[]> {
  return invoke<LogEntry[]>("list_logs");
}

export function appendLog(
  level: LogLevel,
  source: LogSource,
  message: string,
  detail?: LogDetail,
): Promise<void> {
  return invoke<void>("append_log", { level, source, message, detail });
}

export function clearLogs(): Promise<void> {
  return invoke<void>("clear_logs");
}

export function openIssueReport(
  kind: IssueKind,
  includeLogs = false,
): Promise<void> {
  return invoke<void>("open_issue_report", { kind, includeLogs });
}
