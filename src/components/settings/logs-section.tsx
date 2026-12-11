import { listen } from "@tauri-apps/api/event";
import { ArrowDownToLine } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LevelFilter } from "@/components/settings/log-levels";
import { LogRow } from "@/components/settings/log-row";
import { LogsToolbar } from "@/components/settings/logs-toolbar";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { describeError } from "@/lib/errors";
import { clearLogs, type LogEntry, listLogs } from "@/lib/ipc/logs";
import { notifyError } from "@/lib/notify";

const BOTTOM_THRESHOLD = 48;
const LOG_EVENT = "nida://log";

export function LogsSection() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [loading, setLoading] = useState(true);
  const [atBottom, setAtBottom] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);

  const updateAtBottom = useCallback((value: boolean) => {
    atBottomRef.current = value;
    setAtBottom(value);
  }, []);

  const scrollToBottom = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollTop = viewport.scrollHeight;
    updateAtBottom(true);
  }, [updateAtBottom]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setEntries(await listLogs());
    } catch (loadError) {
      notifyError("Could not load logs", {
        description: describeError(loadError),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    listen<LogEntry>(LOG_EVENT, (event) => {
      if (disposed) return;
      setEntries((current) =>
        current.some((entry) => entry.id === event.payload.id)
          ? current
          : [...current, event.payload],
      );
    })
      .then((stop) => {
        if (disposed) stop();
        else unlisten = stop;
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    if (entries.length > 0 && atBottomRef.current) {
      scrollToBottom();
    }
  }, [entries, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const distance =
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
    updateAtBottom(distance <= BOTTOM_THRESHOLD);
  }, [updateAtBottom]);

  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return entries.filter((entry) => {
      if (level !== "all" && entry.level !== level) return false;
      if (!search) return true;
      return [
        entry.timestamp,
        entry.level,
        entry.source,
        entry.message,
        JSON.stringify(entry.detail ?? ""),
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(search);
    });
  }, [entries, level, query]);

  const handleClear = async () => {
    try {
      await clearLogs();
      setEntries([]);
      updateAtBottom(true);
      return true;
    } catch (clearError) {
      notifyError("Could not clear logs", {
        description: describeError(clearError),
      });
      return false;
    }
  };

  return (
    <SettingsSection
      title="Application logs"
      description="All log levels, including debug, are stored locally. Coordinates, labels, and timezone are masked only when a GitHub draft is created; review before sharing."
    >
      <LogsToolbar
        query={query}
        onQueryChange={setQuery}
        level={level}
        onLevelChange={setLevel}
        loading={loading}
        canClear={entries.length > 0}
        onRefresh={() => void refresh()}
        onClear={handleClear}
      />

      <div
        className="flex items-center justify-between gap-2 px-5 py-3 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <span>
          Showing {filtered.length} of {entries.length} entries
        </span>
        {filtered.length > 0 && !atBottom && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Scroll to newest log"
            onClick={scrollToBottom}
          >
            <ArrowDownToLine aria-hidden="true" />
          </Button>
        )}
      </div>

      {loading && entries.length === 0 ? (
        <div
          className="flex justify-center px-5 py-8"
          role="status"
          aria-label="Loading logs"
        >
          <Spinner />
        </div>
      ) : filtered.length === 0 ? (
        <Empty className="border-t border-border/60">
          <EmptyHeader>
            <EmptyTitle>
              {entries.length === 0 ? "No logs yet" : "No matching logs"}
            </EmptyTitle>
            <EmptyDescription>
              {entries.length === 0
                ? "Application events and errors will appear here."
                : "Try another search or log level."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ScrollArea
          className="h-96 max-h-[60svh] border-t border-border/60"
          viewportRef={viewportRef}
          onViewportScroll={handleScroll}
        >
          <ul
            aria-label="Application log entries"
            className="divide-y divide-border/60"
          >
            {filtered.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </ScrollArea>
      )}
    </SettingsSection>
  );
}
