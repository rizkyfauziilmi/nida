import { AlertTriangle, MapPin, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/settings-context";
import {
  TodayContent,
  TodaySkeleton,
  type TomorrowState,
} from "@/components/today/today-content";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAdhanPlaying } from "@/hooks/use-adhan-playing";
import { useNow } from "@/hooks/use-now";
import {
  addDays,
  formatDateLabel,
  todayInTimeZone,
} from "@/lib/domain/datetime";
import { prayerTimesRequest } from "@/lib/domain/prayer-request";
import { previousPrayer } from "@/lib/domain/prayer-view";
import { describeError } from "@/lib/errors";
import { stopAdhan } from "@/lib/ipc/desktop";
import { getPrayerTimes, type PrayerTimesResponse } from "@/lib/ipc/prayer";
import { notifyError } from "@/lib/notify";

type TodayState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      data: PrayerTimesResponse;
      updating: boolean;
    };

export function TodayRoute() {
  const { settings } = useSettings();
  const now = useNow(30_000);
  const date = todayInTimeZone(settings.location.timezone, new Date(now));
  const requestRef = useRef(0);
  const tomorrowRequestRef = useRef(0);
  const tomorrowKeyRef = useRef<string | null>(null);
  const readyRef = useRef(false);
  const [state, setState] = useState<TodayState>({ status: "loading" });
  const [tomorrow, setTomorrow] = useState<TomorrowState>({ status: "idle" });
  const { playing, setPlaying } = useAdhanPlaying();

  const load = useCallback(() => {
    const requestId = ++requestRef.current;
    setState((current) =>
      current.status === "ready"
        ? { ...current, updating: true }
        : { status: "loading" },
    );

    getPrayerTimes(prayerTimesRequest(settings, date))
      .then((data) => {
        if (requestRef.current === requestId) {
          readyRef.current = true;
          setState({ status: "ready", data, updating: false });
        }
      })
      .catch((error: unknown) => {
        if (requestRef.current !== requestId) {
          return;
        }

        setState((current) =>
          current.status === "ready"
            ? { ...current, updating: false }
            : { status: "error", message: describeError(error) },
        );

        if (readyRef.current) {
          notifyError("Could not refresh prayer times", {
            description: describeError(error),
            action: { label: "Try again", onClick: load },
          });
        }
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
    try {
      await stopAdhan();
      setPlaying(false);
    } catch (error) {
      notifyError("Could not stop the Adhan", {
        description: describeError(error),
      });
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
        <TodayContent
          data={state.data}
          settings={settings}
          now={now}
          tomorrow={tomorrow}
          onRetryTomorrow={loadTomorrow}
          adhanPlaying={playing}
          onStopAdhan={handleStopAdhan}
        />
      )}
    </div>
  );
}
