import { LocateFixed } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cityLabel, type NearbyCity } from "@/lib/ipc/locations";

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
  const messages = useMessages();
  const accuracyLabel = formatAccuracy(accuracy);

  return (
    <Alert variant={coarse ? "destructive" : "default"}>
      <LocateFixed aria-hidden="true" />
      <AlertTitle>
        {messages.cities.nearestTitle(cityLabel(nearby.city))}
      </AlertTitle>
      <AlertDescription>
        <p>
          {messages.cities.distance(
            nearby.distanceKm < 1
              ? messages.cities.lessThanKm
              : `${Math.round(nearby.distanceKm)} km`,
          )}
          {accuracyLabel ? messages.cities.accuracy(accuracyLabel) : ""}.
        </p>
        {coarse && <p className="mt-1">{messages.cities.coarse}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onAccept}>
            {messages.cities.useThisCity}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
            {messages.cities.searchInstead}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

function formatAccuracy(meters: number | null): string | null {
  if (meters === null) {
    return null;
  }

  return meters < 1000
    ? `±${Math.round(meters)} m`
    : `±${Math.round(meters / 1000)} km`;
}
