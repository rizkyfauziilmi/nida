import { invoke } from "@tauri-apps/api/core";
import type { Language } from "@/lib/i18n";
import type {
  Adjustments,
  CalculationMethod,
  CustomAngles,
  HighLatitudeRule,
  Madhab,
  PolarEstimation,
  Prayer,
  Rounding,
} from "@/lib/ipc/prayer";

export type LocationSelection = {
  /** GeoNames id when the location came from city search. */
  cityId: number | null;
  label: string;
  latitude: number;
  longitude: number;
  /** IANA timezone identifier. */
  timezone: string;
};

export type CalculationPreferences = {
  method: CalculationMethod;
  madhab: Madhab;
  highLatitudeRule: HighLatitudeRule;
  polarEstimation: PolarEstimation;
  adjustmentsMinutes: Adjustments;
  rounding: Rounding | null;
  customAngles: CustomAngles | null;
};

export type ReminderMinutes = 5 | 10 | 15 | 30;

export type NotificationPreferences = {
  enabled: boolean;
  preReminderEnabled: boolean;
  preReminderMinutes: ReminderMinutes;
  /** Notify before the current prayer's window closes. */
  endReminderEnabled: boolean;
  endReminderMinutes: ReminderMinutes;
};

export type AdhanPrayer = Exclude<Prayer, "sunrise">;

export type AdhanPreferences = {
  enabled: boolean;
  /** Fade scheduled playback and the preview in from silence. */
  fadeIn: boolean;
  /** Pause other players while the scheduled Adhan plays. */
  pauseMedia: boolean;
  /** Stored file name of the imported recording, or null for the bundled one. */
  customSound: string | null;
  volume: number;
  mutedPrayers: AdhanPrayer[];
};

export type WindowCloseBehavior = "minimizeToTray" | "quitApplication";

export type DesktopPreferences = {
  startHidden: boolean;
  closeBehavior: WindowCloseBehavior;
};

export type AppSettings = {
  /** Interface and desktop-notification language. */
  language: Language;
  location: LocationSelection;
  calculation: CalculationPreferences;
  notifications: NotificationPreferences;
  adhan: AdhanPreferences;
  desktop: DesktopPreferences;
};

export type SettingsErrorCode =
  | "corrupt"
  | "unsupported_version"
  | "invalid_location"
  | "invalid_timezone"
  | "invalid_adjustment"
  | "invalid_custom_angles"
  | "invalid_notifications"
  | "invalid_adhan"
  | "storage";

export type SettingsError = {
  code: SettingsErrorCode;
  message: string;
};

export function defaultCalculation(): CalculationPreferences {
  return {
    method: "muslimWorldLeague",
    madhab: "shafi",
    highLatitudeRule: "recommended",
    polarEstimation: "nearestLatitude",
    adjustmentsMinutes: {
      fajr: 0,
      sunrise: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
    },
    rounding: null,
    customAngles: null,
  };
}

export function defaultNotifications(): NotificationPreferences {
  return {
    enabled: true,
    preReminderEnabled: true,
    preReminderMinutes: 10,
    endReminderEnabled: false,
    endReminderMinutes: 10,
  };
}

export function defaultAdhan(): AdhanPreferences {
  return {
    enabled: false,
    fadeIn: true,
    pauseMedia: false,
    customSound: null,
    volume: 70,
    mutedPrayers: [],
  };
}

export function defaultDesktop(): DesktopPreferences {
  return {
    startHidden: true,
    closeBehavior: "minimizeToTray",
  };
}

/** Load saved settings, or `null` when onboarding has not run yet. */
export function getSettings(): Promise<AppSettings | null> {
  return invoke<AppSettings | null>("get_settings");
}

/** Validate and persist settings. */
export function saveSettings(settings: AppSettings): Promise<AppSettings> {
  return invoke<AppSettings>("save_settings", { settings });
}

/** Delete persisted settings and return the app to onboarding. */
export function resetSettings(): Promise<void> {
  return invoke<void>("reset_settings");
}
