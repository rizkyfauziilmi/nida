import { z } from "zod";
import { type City, cityLabel } from "@/lib/ipc/locations";
import {
  type AppSettings,
  type CalculationPreferences,
  defaultAdhan,
  defaultCalculation,
  defaultDesktop,
  defaultNotifications,
  type LocationSelection,
} from "@/lib/ipc/settings";

export type OnboardingDraft = {
  location: LocationSelection | null;
  calculation: CalculationPreferences;
};

export function freshDraft(): OnboardingDraft {
  return { location: null, calculation: defaultCalculation() };
}

export function draftToSettings(draft: OnboardingDraft): AppSettings | null {
  if (!draft.location) {
    return null;
  }

  return {
    location: draft.location,
    calculation: draft.calculation,
    notifications: defaultNotifications(),
    adhan: defaultAdhan(),
    desktop: defaultDesktop(),
  };
}

export function locationFromCity(city: City): LocationSelection {
  return {
    cityId: city.id,
    label: cityLabel(city),
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
  };
}

const coordinate = (name: "Latitude" | "Longitude", limit: number) =>
  z.string().superRefine((raw, ctx) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      ctx.addIssue({ code: "custom", message: `${name} is required.` });
      return;
    }

    // Accept a comma decimal separator, common on non-English keyboards.
    const normalized =
      trimmed.includes(".") || !trimmed.includes(",")
        ? trimmed
        : trimmed.replace(",", ".");
    const value = Number(normalized);
    if (!Number.isFinite(value)) {
      ctx.addIssue({ code: "custom", message: `${name} must be a number.` });
      return;
    }

    if (Math.abs(value) > limit) {
      ctx.addIssue({
        code: "custom",
        message: `${name} must be between -${limit} and ${limit}.`,
      });
    }
  });

export const manualLocationSchema = z.object({
  latitude: coordinate("Latitude", 90),
  longitude: coordinate("Longitude", 180),
  timezone: z.string().trim().min(1, "Choose a timezone for this location."),
});

export type ManualLocationInput = z.input<typeof manualLocationSchema>;

export type ManualLocationErrors = Partial<
  Record<keyof ManualLocationInput, string>
>;

export type ManualLocationResult =
  | { location: LocationSelection; errors: null }
  | { location: null; errors: ManualLocationErrors };

function parseCoordinateValue(raw: string): number {
  const trimmed = raw.trim();
  const normalized =
    trimmed.includes(".") || !trimmed.includes(",")
      ? trimmed
      : trimmed.replace(",", ".");
  return Number(normalized);
}

/** Parse the manual coordinate form without touching the backend. */
export function locationFromManualInput(
  input: ManualLocationInput,
): ManualLocationResult {
  const parsed = manualLocationSchema.safeParse(input);
  if (!parsed.success) {
    const errors: ManualLocationErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof ManualLocationInput | undefined;
      if (key && !errors[key]) {
        errors[key] = issue.message;
      }
    }
    return { location: null, errors };
  }

  const latitude = parseCoordinateValue(parsed.data.latitude);
  const longitude = parseCoordinateValue(parsed.data.longitude);
  const timezone = parsed.data.timezone;

  return {
    location: {
      cityId: null,
      label: `Custom location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
      latitude,
      longitude,
      timezone,
    },
    errors: null,
  };
}

export function coordinatesLabel(location: LocationSelection): string {
  return `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
}
