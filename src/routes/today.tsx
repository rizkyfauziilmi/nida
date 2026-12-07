import { AlertTriangle, MapPin, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { highLatitudeLabel, madhabLabel, methodLabel } from "@/lib/calculation";
import {
  describeCountdown,
  formatClock,
  formatDateLabel,
  nextPrayerIndex,
  todayInTimeZone,
} from "@/lib/datetime";
import { describeError } from "@/lib/errors";
import {
  getPrayerTimes,
  PRAYER_LABELS,
  type PrayerTimesResponse,
} from "@/lib/prayer";
import { prayerTimesRequest } from "@/lib/prayer-request";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: PrayerTimesResponse };

export function TodayRoute() {
  const { settings } = useSettings();
  const now = useNow(30_000);
  const date = todayInTimeZone(settings.location.timezone, new Date(now));
  const requestRef = useRef(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const load = useCallback(() => {
    const requestId = ++requestRef.current;
    setState({ status: "loading" });

    getPrayerTimes(prayerTimesRequest(settings, date))
      .then((data) => {
        if (requestRef.current === requestId) {
          setState({ status: "ready", data });
        }
      })
      .catch((error: unknown) => {
        if (requestRef.current === requestId) {
          setState({ status: "error", message: describeError(error) });
        }
      });
  }, [settings, date]);

  useEffect(() => {
    load();

    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-muted-foreground">{formatDateLabel(date)}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {settings.location.label}
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {settings.location.timezone}
        </p>
      </header>

      {state.status === "loading" && (
        <Card>
          <CardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
            <Spinner />
            Calculating today's prayer times…
          </CardContent>
        </Card>
      )}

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
        <TodayContent data={state.data} settings={settings} now={now} />
      )}
    </div>
  );
}

function TodayContent({
  data,
  settings,
  now,
}: {
  data: PrayerTimesResponse;
  settings: ReturnType<typeof useSettings>["settings"];
  now: number;
}) {
  const nextIndex = nextPrayerIndex(data.times, now);
  const next = nextIndex >= 0 ? data.times[nextIndex] : undefined;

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
      <Card className="border-primary/20 bg-primary/[0.03]">
        <CardContent className="p-6">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {next ? "Next prayer" : "Today's prayers"}
          </p>

          {next ? (
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-3xl font-semibold tracking-tight">
                  {PRAYER_LABELS[next.prayer]}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatClock(next.local, data.timezone)} · in{" "}
                  {describeCountdown(next.epochMs, now)}
                </p>
              </div>
              {next.status !== "actual" && <StatusBadge status={next.status} />}
            </div>
          ) : (
            <p className="mt-2 text-lg font-medium">
              All prayers for today are complete.
            </p>
          )}
        </CardContent>
      </Card>

      <ul className="overflow-hidden rounded-xl border border-border/70 bg-card">
        {data.times.map((time, index) => {
          const isNext = index === nextIndex;

          return (
            <li
              key={time.prayer}
              aria-current={isNext ? "time" : undefined}
              className={cn(
                "flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 last:border-b-0",
                isNext && "bg-secondary/60",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "text-sm",
                    isNext ? "font-semibold" : "font-medium",
                  )}
                >
                  {PRAYER_LABELS[time.prayer]}
                </span>
                {time.status !== "actual" && (
                  <StatusBadge status={time.status} />
                )}
              </div>

              <div className="text-right">
                <p className="text-sm tabular-nums">
                  {formatClock(time.local, data.timezone)}
                </p>
                {isNext && (
                  <p className="text-xs text-muted-foreground">
                    in {describeCountdown(time.epochMs, now)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {data.notes.length > 0 && (
        <Alert>
          <AlertTriangle aria-hidden="true" />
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

      <p className="text-xs text-muted-foreground">
        {methodLabel(settings.calculation.method)} ·{" "}
        {madhabLabel(settings.calculation.madhab)} ·{" "}
        {highLatitudeLabel(settings.calculation.highLatitudeRule)}
      </p>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={status === "estimated" ? "outline" : "secondary"}>
      {status === "estimated" ? "Estimated" : "Adjusted"}
    </Badge>
  );
}
