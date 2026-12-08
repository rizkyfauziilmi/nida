import { AlertTriangle, Info, MapPin, RefreshCw, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useSettings } from "@/app/settings-context";
import { QiblaCard } from "@/components/qibla-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { highLatitudeLabel, madhabLabel, methodLabel } from "@/lib/calculation";
import {
  addDays,
  describeCountdown,
  formatClock,
  formatDateLabel,
  nextPrayerIndex,
  todayInTimeZone,
} from "@/lib/datetime";
import { stopAdhan } from "@/lib/desktop";
import { describeError } from "@/lib/errors";
import {
  getPrayerTimes,
  PRAYER_LABELS,
  type PrayerTime,
  type PrayerTimesResponse,
  type TimeStatus,
} from "@/lib/prayer";
import { prayerTimesRequest } from "@/lib/prayer-request";
import { useAdhanPlaying } from "@/lib/use-adhan-playing";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

type TodayState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      data: PrayerTimesResponse;
      updating: boolean;
      refreshError?: string;
    };

type TomorrowState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; data: PrayerTimesResponse }
  | { status: "error"; message: string };

export function TodayRoute() {
  const { settings } = useSettings();
  const now = useNow(30_000);
  const date = todayInTimeZone(settings.location.timezone, new Date(now));
  const requestRef = useRef(0);
  const tomorrowRequestRef = useRef(0);
  const tomorrowKeyRef = useRef<string | null>(null);
  const [state, setState] = useState<TodayState>({ status: "loading" });
  const [tomorrow, setTomorrow] = useState<TomorrowState>({ status: "idle" });
  const { playing, setPlaying } = useAdhanPlaying();
  const [audioError, setAudioError] = useState<string | null>(null);

  const load = useCallback(() => {
    const requestId = ++requestRef.current;
    setState((current) =>
      current.status === "ready"
        ? { ...current, updating: true, refreshError: undefined }
        : { status: "loading" },
    );

    getPrayerTimes(prayerTimesRequest(settings, date))
      .then((data) => {
        if (requestRef.current === requestId) {
          setState({ status: "ready", data, updating: false });
        }
      })
      .catch((error: unknown) => {
        if (requestRef.current !== requestId) {
          return;
        }

        setState((current) =>
          current.status === "ready"
            ? {
                ...current,
                updating: false,
                refreshError: describeError(error),
              }
            : { status: "error", message: describeError(error) },
        );
      });
  }, [settings, date]);

  useEffect(() => {
    load();

    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const loadTomorrow = useCallback(() => {
    const target = addDays(date, 1);
    const requestId = ++tomorrowRequestRef.current;
    setTomorrow({ status: "loading" });

    getPrayerTimes(prayerTimesRequest(settings, target))
      .then((data) => {
        if (tomorrowRequestRef.current === requestId) {
          setTomorrow({ status: "ready", data });
        }
      })
      .catch((error: unknown) => {
        if (tomorrowRequestRef.current === requestId) {
          setTomorrow({ status: "error", message: describeError(error) });
        }
      });
  }, [date, settings]);

  const lastPrayer =
    state.status === "ready"
      ? previousPrayer(state.data.times, state.data.times.length)
      : undefined;
  const dayComplete = lastPrayer !== undefined && lastPrayer.epochMs <= now;

  useEffect(() => {
    if (!dayComplete) {
      return;
    }

    const target = addDays(date, 1);
    // Settings can change the schedule; a new key reloads tomorrow.
    const key = `${target}|${JSON.stringify(settings)}`;
    if (tomorrowKeyRef.current !== key) {
      tomorrowKeyRef.current = key;
      loadTomorrow();
    }
  }, [dayComplete, date, settings, loadTomorrow]);

  useEffect(() => {
    return () => {
      tomorrowRequestRef.current += 1;
    };
  }, []);

  const handleStopAdhan = async () => {
    setAudioError(null);

    try {
      await stopAdhan();
      setPlaying(false);
    } catch (error) {
      setAudioError(describeError(error));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-sm text-muted-foreground">{formatDateLabel(date)}</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">
          {settings.location.label}
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {settings.location.timezone}
        </p>
      </header>

      {state.status === "loading" && <TodaySkeleton />}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle>Prayer times could not be calculated</AlertTitle>
          <AlertDescription>
            <p>{state.message}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={load}
            >
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && (
        <>
          {state.refreshError && (
            <Alert>
              <AlertTriangle aria-hidden="true" />
              <AlertTitle>Could not refresh</AlertTitle>
              <AlertDescription>
                <p>Showing the last calculation. {state.refreshError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={load}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <TodayContent
            data={state.data}
            settings={settings}
            now={now}
            tomorrow={tomorrow}
            onRetryTomorrow={loadTomorrow}
            remindersLabel={remindersLabel(settings.notifications)}
            adhanEnabled={settings.adhan.enabled}
            adhanPlaying={playing}
            audioError={audioError}
            onStopAdhan={handleStopAdhan}
          />
        </>
      )}
    </div>
  );
}

function TodayContent({
  data,
  settings,
  now,
  tomorrow,
  onRetryTomorrow,
  remindersLabel,
  adhanEnabled,
  adhanPlaying,
  audioError,
  onStopAdhan,
}: {
  data: PrayerTimesResponse;
  settings: ReturnType<typeof useSettings>["settings"];
  now: number;
  tomorrow: TomorrowState;
  onRetryTomorrow: () => void;
  remindersLabel: string;
  adhanEnabled: boolean;
  adhanPlaying: boolean;
  audioError: string | null;
  onStopAdhan: () => void;
}) {
  const nextIndex = nextPrayerIndex(data.times, now);
  const next = nextIndex >= 0 ? data.times[nextIndex] : undefined;
  const tomorrowFajr =
    tomorrow.status === "ready"
      ? tomorrow.data.times.find((time) => time.prayer === "fajr")
      : undefined;
  const hero = next ?? tomorrowFajr;
  const previous = next
    ? previousPrayer(data.times, nextIndex)
    : previousPrayer(data.times, data.times.length);

  if (data.times.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No times for today</EmptyTitle>
          <EmptyDescription>
            The engine returned an empty schedule. Try a different location or
            calculation method.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <section
        aria-label={next ? "Next prayer" : "Prayer status"}
        className="rounded-xl border border-primary/20 bg-primary/[0.03] p-5"
      >
        {hero ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {next ? "Next prayer" : "Tomorrow"}
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">
                  {PRAYER_LABELS[hero.prayer]}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-medium tabular-nums">
                  <time dateTime={hero.local}>
                    {formatClock(hero.local, data.timezone)}
                  </time>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  in {describeCountdown(hero.epochMs, now)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {!next && <Badge variant="outline">Tomorrow</Badge>}
              {hero.status !== "actual" && <StatusBadge status={hero.status} />}
            </div>

            <PrayerProgress
              previous={previous}
              next={hero}
              now={now}
              label={PRAYER_LABELS[hero.prayer]}
            />
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-lg font-medium">
              All prayers for today are complete.
            </p>
            {tomorrow.status === "loading" && (
              <p className="text-sm text-muted-foreground">
                Loading tomorrow's Fajr…
              </p>
            )}
            {tomorrow.status === "error" && (
              <div className="text-sm text-muted-foreground">
                <p>Tomorrow's Fajr could not be loaded. {tomorrow.message}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={onRetryTomorrow}
                >
                  <RefreshCw aria-hidden="true" />
                  Try again
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      <ul className="overflow-hidden rounded-xl border border-border/70 bg-card">
        {data.times.map((time, index) => {
          const isNext = index === nextIndex;
          const isSunrise = time.prayer === "sunrise";
          const isPast = time.epochMs <= now && !isNext;

          return (
            <li
              key={time.prayer}
              aria-current={isNext ? "time" : undefined}
              className={cn(
                "flex items-center justify-between gap-4 border-b border-l-2 border-border/60 border-l-transparent px-4 py-3 last:border-b-0",
                isNext && "border-l-primary bg-secondary/40",
                isPast && !isSunrise && "text-muted-foreground",
                isSunrise && "text-muted-foreground",
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    "text-sm",
                    isNext ? "font-semibold" : "font-medium",
                  )}
                >
                  {PRAYER_LABELS[time.prayer]}
                </span>
                {isSunrise && (
                  <span className="text-xs text-muted-foreground">
                    Not a prayer
                  </span>
                )}
                {isNext && <Badge variant="secondary">Next</Badge>}
                {time.status !== "actual" && (
                  <StatusBadge status={time.status} />
                )}
              </div>

              <p className="text-sm tabular-nums">
                <time dateTime={time.local}>
                  {formatClock(time.local, data.timezone)}
                </time>
              </p>
            </li>
          );
        })}
      </ul>

      <QiblaCard />

      {data.notes.length > 0 && (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Calculation note</AlertTitle>
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              {data.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm">
        <p className="text-muted-foreground">
          <span>{remindersLabel}</span>
          {" · "}
          <span>{adhanEnabled ? "Adhan on" : "Adhan off"}</span>
        </p>
        {adhanPlaying ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStopAdhan}
          >
            <Square aria-hidden="true" />
            Stop Adhan
          </Button>
        ) : (
          <Link
            to="/settings?section=reminders"
            className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Change
          </Link>
        )}
      </div>
      {audioError && (
        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertDescription>{audioError}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          {methodLabel(settings.calculation.method)} ·{" "}
          {madhabLabel(settings.calculation.madhab)} ·{" "}
          {highLatitudeLabel(settings.calculation.highLatitudeRule)}
        </p>
        <Link
          to="/settings?section=calculation"
          className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Change calculation
        </Link>
      </div>
    </>
  );
}

function PrayerProgress({
  previous,
  next,
  now,
  label,
}: {
  previous: PrayerTime | undefined;
  next: PrayerTime;
  now: number;
  label: string;
}) {
  if (!previous) {
    return null;
  }

  const total = next.epochMs - previous.epochMs;
  if (total <= 0) {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, (now - previous.epochMs) / total));
  const percent = Math.round(ratio * 100);

  return (
    <div
      role="progressbar"
      aria-label={`Time from ${PRAYER_LABELS[previous.prayer]} to ${label}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary/70 transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Calculating today's prayer times"
      className="flex flex-col gap-4"
    >
      <div className="rounded-xl border border-border/70 bg-card p-5">
        <Skeleton className="h-3 w-20" />
        <div className="mt-3 flex items-start justify-between gap-4">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-8 w-20" />
        </div>
        <Skeleton className="mt-3 h-4 w-24" />
        <Skeleton className="mt-4 h-1.5 w-full" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        {["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 last:border-b-0"
          >
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
      <span className="sr-only">Calculating today's prayer times…</span>
    </div>
  );
}

function StatusBadge({ status }: { status: TimeStatus }) {
  return (
    <Badge variant={status === "estimated" ? "outline" : "secondary"}>
      {status === "estimated" ? "Estimated" : "Adjusted"}
    </Badge>
  );
}

/** The nearest non-sunrise prayer strictly before `index`. */
function previousPrayer(
  times: readonly PrayerTime[],
  index: number,
): PrayerTime | undefined {
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    if (times[cursor].prayer !== "sunrise") {
      return times[cursor];
    }
  }

  return undefined;
}

function remindersLabel(
  preferences: ReturnType<typeof useSettings>["settings"]["notifications"],
): string {
  if (!preferences.enabled) {
    return "Reminders off";
  }

  if (!preferences.preReminderEnabled) {
    return "Reminders on at prayer time";
  }

  return `Reminders on · ${preferences.preReminderMinutes} min before`;
}
