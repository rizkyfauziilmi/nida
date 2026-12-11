import { useQueryClient } from "@tanstack/react-query";
import { listen } from "@tauri-apps/api/event";
import { ArrowDownToLine } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMessages } from "@/app/language-context";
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
import { useClearLogs, useLogs } from "@/hooks/queries/logs";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import { describeError } from "@/lib/errors";
import type { LogEntry } from "@/lib/ipc/logs";
import { notifyError } from "@/lib/notify";
import { queryKeys } from "@/lib/query/keys";

const BOTTOM_THRESHOLD = 48;
const LOG_EVENT = "nida://log";

export function LogsSection() {
  const messages = useMessages();
  const queryClient = useQueryClient();
  const logs = useLogs();
  const clearLogs = useClearLogs();
  const entries = logs.data ?? [];
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [atBottom, setAtBottom] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);

  useQueryErrorToast(logs.error, messages.settings.logs.loadFailed);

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

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    listen<LogEntry>(LOG_EVENT, (event) => {
      if (disposed) return;

      queryClient.setQueryData<LogEntry[]>(queryKeys.logs, (current) => {
        const list = current ?? [];
        return list.some((entry) => entry.id === event.payload.id)
          ? list
          : [...list, event.payload];
      });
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
  }, [queryClient]);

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
      await clearLogs.mutateAsync();
      updateAtBottom(true);
      return true;
    } catch (clearError) {
      notifyError(messages.settings.logs.clearFailed, {
        description: describeError(clearError, messages.errors.generic),
      });
      return false;
    }
  };

  return (
    <SettingsSection
      title={messages.settings.logs.title}
      description={messages.settings.logs.description}
    >
      <LogsToolbar
        query={query}
        onQueryChange={setQuery}
        level={level}
        onLevelChange={setLevel}
        loading={logs.isFetching}
        canClear={entries.length > 0}
        onRefresh={() => void logs.refetch()}
        onClear={handleClear}
      />

      <div
        className="flex items-center justify-between gap-2 px-5 py-3 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <span>
          {messages.settings.logs.showing(filtered.length, entries.length)}
        </span>
        {filtered.length > 0 && !atBottom && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={messages.settings.logs.scrollNewest}
            onClick={scrollToBottom}
          >
            <ArrowDownToLine aria-hidden="true" />
          </Button>
        )}
      </div>

      {logs.isPending && entries.length === 0 ? (
        <div
          className="flex justify-center px-5 py-8"
          role="status"
          aria-label={messages.settings.logs.loadingLabel}
        >
          <Spinner />
        </div>
      ) : filtered.length === 0 ? (
        <Empty className="border-t border-border/60">
          <EmptyHeader>
            <EmptyTitle>
              {entries.length === 0
                ? messages.settings.logs.noLogs
                : messages.settings.logs.noMatching}
            </EmptyTitle>
            <EmptyDescription>
              {entries.length === 0
                ? messages.settings.logs.noLogsBody
                : messages.settings.logs.noMatchingBody}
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
            aria-label={messages.settings.logs.entriesLabel}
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
