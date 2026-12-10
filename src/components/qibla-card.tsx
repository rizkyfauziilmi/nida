import { Compass } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { QiblaReading } from "@/components/qibla-reading";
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
import { getQiblaDirection } from "@/lib/ipc/qibla";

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
