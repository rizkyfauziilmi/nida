import { z } from "zod";
import type { Theme } from "@/components/theme-provider";
import { detectLanguage, type Messages } from "@/lib/i18n";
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
  language: AppSettings["language"];
  theme: Theme;
};

export function freshDraft(theme: Theme = "system"): OnboardingDraft {
  return {
    location: null,
    calculation: defaultCalculation(),
    language: detectLanguage(),
    theme,
  };
}

export function draftToSettings(draft: OnboardingDraft): AppSettings | null {
  if (!draft.location) {
    return null;
  }

  return {
    language: draft.language,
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

const coordinate = (name: string, limit: number, messages: Messages) =>
  z.string().superRefine((raw, ctx) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      ctx.addIssue({
        code: "custom",
        message: messages.manualLocation.errors.required(name),
      });
      return;
    }

    // Accept a comma decimal separator, common on non-English keyboards.
    const normalized =
      trimmed.includes(".") || !trimmed.includes(",")
        ? trimmed
        : trimmed.replace(",", ".");
    const value = Number(normalized);
    if (!Number.isFinite(value)) {
      ctx.addIssue({
        code: "custom",
        message: messages.manualLocation.errors.mustBeNumber(name),
      });
      return;
    }

    if (Math.abs(value) > limit) {
      ctx.addIssue({
        code: "custom",
        message: messages.manualLocation.errors.range(name, limit),
      });
    }
  });

export function manualLocationSchema(messages: Messages) {
  return z.object({
    latitude: coordinate(messages.manualLocation.latitude, 90, messages),
    longitude: coordinate(messages.manualLocation.longitude, 180, messages),
    timezone: z.string().trim().min(1, messages.manualLocation.errors.timezone),
  });
}

export type ManualLocationInput = z.input<
  ReturnType<typeof manualLocationSchema>
>;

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
  messages: Messages,
): ManualLocationResult {
  const parsed = manualLocationSchema(messages).safeParse(input);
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
      label: messages.onboarding.customLocation(
        latitude.toFixed(4),
        longitude.toFixed(4),
      ),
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
