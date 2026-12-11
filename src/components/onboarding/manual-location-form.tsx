import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { TimezoneCombobox } from "@/components/onboarding/timezone-combobox";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  locationFromManualInput,
  type ManualLocationInput,
  manualLocationSchema,
} from "@/lib/domain/onboarding";
import { describeError } from "@/lib/errors";
import { listTimezones } from "@/lib/ipc/locations";
import type { LocationSelection } from "@/lib/ipc/settings";
import { notifyError } from "@/lib/notify";

function defaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function ManualLocationForm({
  initial,
  onSelect,
}: {
  initial: LocationSelection | null;
  onSelect: (location: LocationSelection) => void;
}) {
  const [timezones, setTimezones] = useState<string[]>([]);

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
          notifyError("Could not load timezones", {
            description: describeError(error),
          });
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
                IANA timezone for these coordinates. It is prefilled from this
                computer.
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
