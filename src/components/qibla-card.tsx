import { Compass } from "lucide-react";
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
import { useQiblaDirection } from "@/hooks/queries/qibla";
import { describeError } from "@/lib/errors";

export function QiblaCard() {
  const { settings } = useSettings();
  const { latitude, longitude } = settings.location;
  const query = useQiblaDirection({ latitude, longitude });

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
        {query.isPending && (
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

        {query.isError && (
          <Alert variant="destructive">
            <AlertTitle>Qibla direction could not be calculated</AlertTitle>
            <AlertDescription>{describeError(query.error)}</AlertDescription>
          </Alert>
        )}

        {query.data && (
          <QiblaReading bearingDegrees={query.data.bearingDegrees} />
        )}
      </CardContent>
    </Card>
  );
}
