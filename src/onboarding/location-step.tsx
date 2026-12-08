import { zodResolver } from "@hookform/resolvers/zod";
import { LocateFixed, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { describeError } from "@/lib/errors";
import { deviceCoordinates, isGeolocationFailure } from "@/lib/geolocation";
import {
  cityLabel,
  listTimezones,
  type NearbyCity,
  nearestCity,
} from "@/lib/locations";
import {
  coordinatesLabel,
  locationFromCity,
  locationFromManualInput,
  type ManualLocationInput,
  manualLocationSchema,
} from "@/lib/onboarding";
import type { LocationSelection } from "@/lib/settings";
import { CitySearch } from "./city-search";
import { TimezoneCombobox } from "./timezone-combobox";

const COARSE_ACCURACY_METERS = 20_000;
const FAR_DISTANCE_KM = 25;

type LocationSuggestion = {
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
  const defaultTab = value && value.cityId === null ? "manual" : "search";
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<LocationSuggestion | null>(null);

  const selectLocation = (location: LocationSelection) => {
    onChange(location);
    setSuggestion(null);
  };

  const detectLocation = async () => {
    setDetecting(true);
    setDetectError(null);
    setSuggestion(null);

    try {
      const coordinates = await deviceCoordinates();
      const nearby = await nearestCity(
        coordinates.latitude,
        coordinates.longitude,
      );
      setSuggestion({ nearby, accuracy: coordinates.accuracy });
    } catch (error) {
      const geolocationFailure = isGeolocationFailure(error);
      setDetectError(geolocationFailure ? error.message : describeError(error));
    } finally {
      setDetecting(false);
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
  const accuracyLabel = suggestion ? formatAccuracy(suggestion.accuracy) : null;

  return (
    <div className="flex flex-col gap-6">
      {showHeading && (
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Where do you pray?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a city or enter coordinates. Search works offline.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={detectLocation}
            disabled={detecting}
          >
            {detecting ? <Spinner /> : <LocateFixed aria-hidden="true" />}
            {detecting ? "Finding nearest city…" : "Use my location"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Uses your system location service. Nida does not upload your
            coordinates.
          </p>
        </div>
        {detectError && (
          <Alert>
            <AlertDescription>{detectError}</AlertDescription>
          </Alert>
        )}
        {suggestion && (
          <Alert variant={coarse ? "destructive" : "default"}>
            <LocateFixed aria-hidden="true" />
            <AlertTitle>
              Nearest city: {cityLabel(suggestion.nearby.city)}
            </AlertTitle>
            <AlertDescription>
              <p>
                {formatDistance(suggestion.nearby.distanceKm)} from the detected
                point
                {accuracyLabel ? ` · system accuracy ${accuracyLabel}` : ""}.
              </p>
              {coarse && (
                <p className="mt-1">
                  Your system location looks coarse, so check the city before
                  using it.
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={acceptSuggestion}>
                  Use this city
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSuggestion(null)}
                >
                  Search instead
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}
      </div>

      <Tabs defaultValue={defaultTab} className="gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="search">Search city</TabsTrigger>
          <TabsTrigger value="manual">Coordinates</TabsTrigger>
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
        <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-secondary/40 p-4">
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

function defaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function ManualLocationForm({
  initial,
  onSelect,
}: {
  initial: LocationSelection | null;
  onSelect: (location: LocationSelection) => void;
}) {
  const [timezones, setTimezones] = useState<string[]>([]);
  const [timezoneError, setTimezoneError] = useState<string | null>(null);

  const form = useForm<ManualLocationInput>({
    resolver: zodResolver(manualLocationSchema),
    defaultValues: {
      latitude: initial ? String(initial.latitude) : "",
      longitude: initial ? String(initial.longitude) : "",
      timezone: initial?.timezone ?? defaultTimezone(),
    },
  });

  useEffect(() => {
    form.reset({
      latitude: initial ? String(initial.latitude) : "",
      longitude: initial ? String(initial.longitude) : "",
      timezone: initial?.timezone ?? defaultTimezone(),
    });
  }, [form, initial]);

  useEffect(() => {
    let active = true;

    listTimezones()
      .then((zones) => {
        if (active) {
          setTimezones(zones);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setTimezoneError(describeError(error));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const onSubmit = (values: ManualLocationInput) => {
    const result = locationFromManualInput(values);
    if (result.location) {
      onSelect(result.location);
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          name="latitude"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="manual-latitude">Latitude</FieldLabel>
              <Input
                {...field}
                id="manual-latitude"
                inputMode="decimal"
                placeholder="-6.2146"
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Between -90 and 90.</FieldDescription>
              )}
            </Field>
          )}
        />

        <Controller
          name="longitude"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="manual-longitude">Longitude</FieldLabel>
              <Input
                {...field}
                id="manual-longitude"
                inputMode="decimal"
                placeholder="106.8451"
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Between -180 and 180.</FieldDescription>
              )}
            </Field>
          )}
        />
      </div>

      <Controller
        name="timezone"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="manual-timezone">Timezone</FieldLabel>
            <TimezoneCombobox
              id="manual-timezone"
              value={field.value}
              onChange={field.onChange}
              timezones={timezones}
              disabled={timezones.length === 0}
              invalid={fieldState.invalid}
            />
            {fieldState.invalid ? (
              <FieldError errors={[fieldState.error]} />
            ) : (
              <FieldDescription>
                {timezoneError ??
                  "IANA timezone for these coordinates. It is prefilled from this computer."}
              </FieldDescription>
            )}
          </Field>
        )}
      />

      <Button type="submit" variant="outline" className="self-start">
        Use these coordinates
      </Button>
    </form>
  );
}
