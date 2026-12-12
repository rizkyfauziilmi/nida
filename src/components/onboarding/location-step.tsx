import { LocateFixed, MapPin } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/app/language-context";
import { CitySearch } from "@/components/onboarding/city-search";
import { LocationSuggestion } from "@/components/onboarding/location-suggestion";
import { ManualLocationForm } from "@/components/onboarding/manual-location-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNearestCity } from "@/hooks/queries/locations";
import {
  deviceCoordinates,
  isGeolocationFailure,
} from "@/lib/browser/geolocation";
import { coordinatesLabel, locationFromCity } from "@/lib/domain/onboarding";
import { describeError } from "@/lib/errors";
import type { NearbyCity } from "@/lib/ipc/locations";
import type { LocationSelection } from "@/lib/ipc/settings";
import { notifyError } from "@/lib/notify";

const COARSE_ACCURACY_METERS = 20_000;
const FAR_DISTANCE_KM = 25;

type LocationSuggestionState = {
  nearby: NearbyCity;
  accuracy: number | null;
};

export function LocationStep({
  value,
  onChange,
  showHeading = true,
  autoFocusSearch = false,
}: {
  value: LocationSelection | null;
  onChange: (location: LocationSelection) => void;
  showHeading?: boolean;
  autoFocusSearch?: boolean;
}) {
  const messages = useMessages();
  const defaultTab = value && value.cityId === null ? "manual" : "search";
  const nearestCity = useNearestCity();
  const [suggestion, setSuggestion] = useState<LocationSuggestionState | null>(
    null,
  );

  const selectLocation = (location: LocationSelection) => {
    onChange(location);
    setSuggestion(null);
  };

  const detectLocation = async () => {
    setSuggestion(null);

    try {
      const coordinates = await deviceCoordinates();
      const nearby = await nearestCity.mutateAsync({
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });
      setSuggestion({ nearby, accuracy: coordinates.accuracy });
    } catch (error) {
      const geolocationFailure = isGeolocationFailure(error);
      notifyError(messages.onboarding.locationFailed, {
        description: geolocationFailure
          ? error.message
          : describeError(error, messages.errors.generic),
      });
    }
  };

  const acceptSuggestion = () => {
    if (!suggestion) {
      return;
    }

    selectLocation(locationFromCity(suggestion.nearby.city));
  };

  const coarse =
    suggestion !== null &&
    ((suggestion.accuracy !== null &&
      suggestion.accuracy > COARSE_ACCURACY_METERS) ||
      suggestion.nearby.distanceKm > FAR_DISTANCE_KM);

  return (
    <div className="flex flex-col gap-6">
      {showHeading && (
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            {messages.onboarding.locationTitle}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.onboarding.locationBody}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={detectLocation}
            disabled={nearestCity.isPending}
          >
            {nearestCity.isPending ? (
              <Spinner />
            ) : (
              <LocateFixed aria-hidden="true" />
            )}
            {nearestCity.isPending
              ? messages.onboarding.findingNearestCity
              : messages.onboarding.useMyLocation}
          </Button>
          <p className="text-xs text-muted-foreground">
            {messages.onboarding.locationPrivacy}
          </p>
        </div>
        {suggestion && (
          <LocationSuggestion
            nearby={suggestion.nearby}
            accuracy={suggestion.accuracy}
            coarse={coarse}
            onAccept={acceptSuggestion}
            onDismiss={() => setSuggestion(null)}
          />
        )}
      </div>

      <Tabs defaultValue={defaultTab} className="gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="search">
            {messages.onboarding.searchCityTab}
          </TabsTrigger>
          <TabsTrigger value="manual">
            {messages.onboarding.coordinatesTab}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="search">
          <CitySearch
            selected={value}
            onSelect={selectLocation}
            autoFocus={autoFocusSearch}
          />
        </TabsContent>

        <TabsContent value="manual">
          <ManualLocationForm initial={value} onSelect={selectLocation} />
        </TabsContent>
      </Tabs>

      {value && (
        <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-secondary/40 p-4">
          <MapPin
            className="mt-0.5 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">{value.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {coordinatesLabel(value)} · {value.timezone}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
