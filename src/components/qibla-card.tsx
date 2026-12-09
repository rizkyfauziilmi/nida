import { ArrowUp, Compass } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { KaabaIcon } from "@/components/kaaba-icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { describeError } from "@/lib/errors";
import {
  cardinalDirection,
  getQiblaDirection,
  normalizeDegrees,
} from "@/lib/ipc/qibla";

type QiblaState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; bearingDegrees: number };

export function QiblaCard() {
  const { settings } = useSettings();
  const { latitude, longitude } = settings.location;
  const [state, setState] = useState<QiblaState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    getQiblaDirection({ latitude, longitude })
      .then(({ bearingDegrees }) => {
        if (!cancelled) {
          setState({ status: "ready", bearingDegrees });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ status: "error", message: describeError(error) });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Compass
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          Qibla
        </CardTitle>
        <CardDescription>
          Direction to the Kaaba from your saved location.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state.status === "loading" && (
          <div
            role="status"
            aria-busy="true"
            aria-label="Calculating the qibla direction"
            className="flex items-center gap-5"
          >
            <Skeleton className="size-32 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        )}

        {state.status === "error" && (
          <Alert variant="destructive">
            <AlertTitle>Qibla direction could not be calculated</AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        )}

        {state.status === "ready" && (
          <QiblaReading bearingDegrees={state.bearingDegrees} />
        )}
      </CardContent>
    </Card>
  );
}

function QiblaReading({ bearingDegrees }: { bearingDegrees: number }) {
  const bearing = normalizeDegrees(bearingDegrees);
  const rounded = Math.round(bearing) % 360;
  const cardinal = cardinalDirection(bearing);

  return (
    <div className="flex items-center gap-5">
      <div
        role="img"
        aria-label={`Qibla is ${rounded} degrees from true north`}
        className="relative size-32 shrink-0 rounded-full border border-border/70 bg-secondary/30"
      >
        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] leading-none font-medium tracking-wide text-muted-foreground">
          N
        </span>
        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${bearing}deg)` }}
          aria-hidden="true"
        >
          <KaabaIcon
            className="absolute top-3.5 left-1/2 size-5 text-primary"
            style={{ transform: `translateX(-50%) rotate(${-bearing}deg)` }}
          />
          <ArrowUp className="absolute top-10 left-1/2 size-10 -translate-x-1/2 text-primary" />
        </div>
      </div>

      <div>
        <p className="text-3xl font-semibold tabular-nums">{rounded}°</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {cardinal} · from true north
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Use a compass to align. This is not a live device heading.
        </p>
      </div>
    </div>
  );
}
