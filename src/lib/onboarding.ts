import { type City, cityLabel } from "./locations";
import {
  type AppSettings,
  type CalculationPreferences,
  defaultAdhan,
  defaultCalculation,
  defaultDesktop,
  defaultNotifications,
  type LocationSelection,
} from "./settings";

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

export type ManualLocationInput = {
  latitude: string;
  longitude: string;
  timezone: string;
};

export type ManualLocationErrors = Partial<
  Record<keyof ManualLocationInput, string>
>;

export type ManualLocationResult =
  | { location: LocationSelection; errors: null }
  | { location: null; errors: ManualLocationErrors };

/** Parse the manual coordinate form without touching the backend. */
export function locationFromManualInput(
  input: ManualLocationInput,
): ManualLocationResult {
  const errors: ManualLocationErrors = {};
  const latitude = parseCoordinate(
    input.latitude,
    "Latitude",
    90,
    errors,
    "latitude",
  );
  const longitude = parseCoordinate(
    input.longitude,
    "Longitude",
    180,
    errors,
    "longitude",
  );
  const timezone = input.timezone.trim();

  if (!timezone) {
    errors.timezone = "Choose a timezone for this location.";
  }

  if (latitude === null || longitude === null || !timezone) {
    return { location: null, errors };
  }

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

function parseCoordinate(
  raw: string,
  name: string,
  limit: number,
  errors: ManualLocationErrors,
  key: "latitude" | "longitude",
): number | null {
  const trimmed = raw.trim();

  if (!trimmed) {
    errors[key] = `${name} is required.`;
    return null;
  }

  // Accept a comma decimal separator, common on non-English keyboards.
  const normalized =
    trimmed.includes(".") || !trimmed.includes(",")
      ? trimmed
      : trimmed.replace(",", ".");
  const value = Number(normalized);

  if (!Number.isFinite(value)) {
    errors[key] = `${name} must be a number.`;
    return null;
  }

  if (Math.abs(value) > limit) {
    errors[key] = `${name} must be between -${limit} and ${limit}.`;
    return null;
  }

  return value;
}

export function coordinatesLabel(location: LocationSelection): string {
  return `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
}
