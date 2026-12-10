import { LocateFixed } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cityLabel, type NearbyCity } from "@/lib/ipc/locations";

function formatDistance(km: number): string {
  return km < 1 ? "Less than 1 km" : `${Math.round(km)} km`;
}

function formatAccuracy(meters: number | null): string | null {
  if (meters === null) {
    return null;
  }

  return meters < 1000
    ? `±${Math.round(meters)} m`
    : `±${Math.round(meters / 1000)} km`;
}

export function LocationSuggestion({
  nearby,
  accuracy,
  coarse,
  onAccept,
  onDismiss,
}: {
  nearby: NearbyCity;
  accuracy: number | null;
  coarse: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}) {
  const accuracyLabel = formatAccuracy(accuracy);

  return (
    <Alert variant={coarse ? "destructive" : "default"}>
      <LocateFixed aria-hidden="true" />
      <AlertTitle>Nearest city: {cityLabel(nearby.city)}</AlertTitle>
      <AlertDescription>
        <p>
          {formatDistance(nearby.distanceKm)} from the detected point
          {accuracyLabel ? ` · system accuracy ${accuracyLabel}` : ""}.
        </p>
        {coarse && (
          <p className="mt-1">
            Your system location looks coarse, so check the city before using
            it.
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onAccept}>
            Use this city
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
            Search instead
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
