import { appendLog, type LogDetail } from "@/lib/ipc/logs";

function record(level: "warn" | "error", message: string, detail?: LogDetail) {
  void appendLog(level, "ui", message, detail).catch(() => undefined);
}

export function installLogHandlers() {
  window.addEventListener("error", (event) => {
    record("error", "Unhandled UI error", {
      stack: stackFrames(event.error?.stack),
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    record(
      "warn",
      "Unhandled promise rejection",
      event.reason instanceof Error
        ? { stack: stackFrames(event.reason.stack) }
        : undefined,
    );
  });
}

function stackFrames(stack: string | undefined) {
  return stack?.split("\n").slice(1).join("\n");
}
