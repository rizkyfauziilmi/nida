import { listen } from "@tauri-apps/api/event";
import {
  AlertTriangle,
  ArrowDownToLine,
  ChevronDown,
  Minus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ReportBugDialog } from "@/components/settings/report-issue-dialog";
import { SettingsSection } from "@/components/settings/settings-section";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { describeError } from "@/lib/errors";
import { clearLogs, type LogEntry, type LogLevel, listLogs } from "@/lib/logs";

const LEVELS = ["all", "error", "warn", "info", "debug"] as const;
type LevelFilter = (typeof LEVELS)[number];
const BOTTOM_THRESHOLD = 48;
const LOG_EVENT = "nida://log";

export function LogsSection() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
    setError(null);
    try {
      setEntries(await listLogs());
    } catch (loadError) {
      setError(describeError(loadError));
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
    setError(null);
    try {
      await clearLogs();
      setEntries([]);
      updateAtBottom(true);
    } catch (clearError) {
      setError(describeError(clearError));
    }
  };

  return (
    <SettingsSection
      title="Application logs"
      description="All log levels, including debug, are stored locally. Coordinates, labels, and timezone are masked only when a GitHub draft is created; review before sharing."
    >
      <div className="flex flex-wrap items-center gap-2 px-5 py-4">
        <InputGroup className="min-w-52 flex-1">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search logs"
            placeholder="Search logs…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        <Select
          items={LEVELS.map((value) => ({
            value,
            label: value === "all" ? "All levels" : titleCase(value),
          }))}
          value={level}
          onValueChange={(value) => {
            if (isLevelFilter(value)) setLevel(value);
          }}
        >
          <SelectTrigger aria-label="Filter log type" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEVELS.map((value) => (
              <SelectItem key={value} value={value}>
                {value === "all" ? "All levels" : titleCase(value)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={loading}
        >
          {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
          Refresh
        </Button>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={entries.length === 0}
              />
            }
          >
            <Trash2 aria-hidden="true" />
            Clear
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear application logs?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes the local log history from this device.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => void handleClear()}
              >
                Clear logs
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <ReportBugDialog onError={setError} />
      </div>

      {error && (
        <div className="px-5 pb-3">
          <Alert variant="destructive">
            <AlertTriangle aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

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

function LogRow({ entry }: { entry: LogEntry }) {
  const hasDetail = entry.detail !== null;

  return (
    <li className="px-5 py-3">
      <Collapsible disabled={!hasDetail}>
        <div className="flex items-start gap-3">
          <Badge variant={levelVariant(entry.level)}>{entry.level}</Badge>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm">{entry.message}</span>
            <span className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <span>{entry.source}</span>
              <time dateTime={entry.timestamp}>
                {formatTimestamp(entry.timestamp)}
              </time>
            </span>
          </span>
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!hasDetail}
              />
            }
          >
            {hasDetail ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <Minus aria-hidden="true" />
            )}
            {hasDetail ? "Details" : "No details"}
          </CollapsibleTrigger>
        </div>
        {hasDetail && (
          <CollapsibleContent className="mt-3 rounded-lg bg-muted/50 p-3 text-xs">
            <pre className="overflow-x-auto whitespace-pre-wrap break-words">
              {JSON.stringify(entry.detail, null, 2)}
            </pre>
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  );
}

function levelVariant(
  level: LogLevel,
): "default" | "destructive" | "secondary" | "outline" {
  if (level === "error") return "destructive";
  if (level === "warn") return "secondary";
  if (level === "info") return "default";
  return "outline";
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString();
}

function titleCase(value: string) {
  return `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
}

function isLevelFilter(value: string | null): value is LevelFilter {
  return value !== null && LEVELS.some((level) => level === value);
}
