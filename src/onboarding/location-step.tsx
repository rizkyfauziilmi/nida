import { MapPin } from "lucide-react";
import { type SubmitEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { describeError } from "@/lib/errors";
import { listTimezones } from "@/lib/locations";
import {
  coordinatesLabel,
  locationFromManualInput,
  type ManualLocationErrors,
} from "@/lib/onboarding";
import type { LocationSelection } from "@/lib/settings";
import { CitySearch } from "./city-search";
import { TimezoneCombobox } from "./timezone-combobox";

export function LocationStep({
  value,
  onChange,
}: {
  value: LocationSelection | null;
  onChange: (location: LocationSelection) => void;
}) {
  const defaultTab = value && value.cityId === null ? "manual" : "search";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Where do you pray?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a city or enter coordinates. Search works offline.
        </p>
      </div>

      <Tabs defaultValue={defaultTab} className="gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="search">Search city</TabsTrigger>
          <TabsTrigger value="manual">Coordinates</TabsTrigger>
        </TabsList>

        <TabsContent value="search">
          <CitySearch selected={value} onSelect={onChange} />
        </TabsContent>

        <TabsContent value="manual">
          <ManualLocationForm initial={value} onSelect={onChange} />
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
  const [latitude, setLatitude] = useState(
    initial ? String(initial.latitude) : "",
  );
  const [longitude, setLongitude] = useState(
    initial ? String(initial.longitude) : "",
  );
  const [timezone, setTimezone] = useState(
    initial?.timezone ?? defaultTimezone(),
  );
  const [errors, setErrors] = useState<ManualLocationErrors>({});
  const [timezones, setTimezones] = useState<string[]>([]);
  const [timezoneError, setTimezoneError] = useState<string | null>(null);

  useEffect(() => {
    setLatitude(initial ? String(initial.latitude) : "");
    setLongitude(initial ? String(initial.longitude) : "");
    setTimezone(initial?.timezone ?? defaultTimezone());
  }, [initial]);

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

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = locationFromManualInput({
      latitude,
      longitude,
      timezone,
    });

    if (result.location) {
      setErrors({});
      onSelect(result.location);
      return;
    }

    setErrors(result.errors);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={errors.latitude ? true : undefined}>
          <FieldLabel htmlFor="manual-latitude">Latitude</FieldLabel>
          <Input
            id="manual-latitude"
            inputMode="decimal"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            placeholder="-6.2146"
            autoComplete="off"
            aria-invalid={errors.latitude ? true : undefined}
          />
          {errors.latitude ? (
            <FieldError>{errors.latitude}</FieldError>
          ) : (
            <FieldDescription>Between -90 and 90.</FieldDescription>
          )}
        </Field>

        <Field data-invalid={errors.longitude ? true : undefined}>
          <FieldLabel htmlFor="manual-longitude">Longitude</FieldLabel>
          <Input
            id="manual-longitude"
            inputMode="decimal"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            placeholder="106.8451"
            autoComplete="off"
            aria-invalid={errors.longitude ? true : undefined}
          />
          {errors.longitude ? (
            <FieldError>{errors.longitude}</FieldError>
          ) : (
            <FieldDescription>Between -180 and 180.</FieldDescription>
          )}
        </Field>
      </div>

      <Field data-invalid={errors.timezone ? true : undefined}>
        <FieldLabel htmlFor="manual-timezone">Timezone</FieldLabel>
        <TimezoneCombobox
          id="manual-timezone"
          value={timezone}
          onChange={setTimezone}
          timezones={timezones}
          disabled={timezones.length === 0}
          invalid={Boolean(errors.timezone)}
        />
        {errors.timezone ? (
          <FieldError>{errors.timezone}</FieldError>
        ) : (
          <FieldDescription>
            {timezoneError ??
              "IANA timezone for these coordinates. It is prefilled from this computer."}
          </FieldDescription>
        )}
      </Field>

      <Button type="submit" variant="outline" className="self-start">
        Use these coordinates
      </Button>
    </form>
  );
}
