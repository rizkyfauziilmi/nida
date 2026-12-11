import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useMessages } from "@/app/language-context";
import { TimezoneCombobox } from "@/components/onboarding/timezone-combobox";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useTimezones } from "@/hooks/queries/locations";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import {
  locationFromManualInput,
  type ManualLocationInput,
  manualLocationSchema,
} from "@/lib/domain/onboarding";
import type { LocationSelection } from "@/lib/ipc/settings";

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
  const messages = useMessages();
  const schema = useMemo(() => manualLocationSchema(messages), [messages]);
  const timezonesQuery = useTimezones();
  const timezones = timezonesQuery.data ?? [];

  useQueryErrorToast(
    timezonesQuery.error,
    messages.manualLocation.couldNotLoadTimezones,
  );

  const form = useForm<ManualLocationInput>({
    resolver: zodResolver(schema),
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

  const onSubmit = (values: ManualLocationInput) => {
    const result = locationFromManualInput(values, messages);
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
              <FieldLabel htmlFor="manual-latitude">
                {messages.manualLocation.latitude}
              </FieldLabel>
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
                <FieldDescription>
                  {messages.manualLocation.latitudeHint}
                </FieldDescription>
              )}
            </Field>
          )}
        />

        <Controller
          name="longitude"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="manual-longitude">
                {messages.manualLocation.longitude}
              </FieldLabel>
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
                <FieldDescription>
                  {messages.manualLocation.longitudeHint}
                </FieldDescription>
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
            <FieldLabel htmlFor="manual-timezone">
              {messages.manualLocation.timezone}
            </FieldLabel>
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
                {messages.manualLocation.timezoneHint}
              </FieldDescription>
            )}
          </Field>
        )}
      />

      <Button type="submit" variant="outline" className="self-start">
        {messages.manualLocation.submit}
      </Button>
    </form>
  );
}
