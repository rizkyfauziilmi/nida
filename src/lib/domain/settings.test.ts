import { describe, expect, test } from "vitest";
import { savedSettingsTitle } from "@/lib/domain/settings";
import type { AppSettings } from "@/lib/ipc/settings";

const settings: AppSettings = {
  location: {
    cityId: 1_642_911,
    label: "Jakarta, Indonesia",
    latitude: -6.21462,
    longitude: 106.84513,
    timezone: "Asia/Jakarta",
  },
  calculation: {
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
    rounding: "nearest",
    customAngles: null,
  },
  notifications: {
    enabled: true,
    preReminderEnabled: true,
    preReminderMinutes: 10,
  },
  adhan: { enabled: false, volume: 70, mutedPrayers: [] },
  desktop: { startHidden: true, closeBehavior: "minimizeToTray" },
};

describe("savedSettingsTitle", () => {
  test.each([
    ["location", { ...settings.location, label: "Bandung, Indonesia" }],
    [
      "calculation",
      {
        ...settings.calculation,
        adjustmentsMinutes: {
          ...settings.calculation.adjustmentsMinutes,
          fajr: 2,
        },
      },
    ],
    ["notifications", { ...settings.notifications, enabled: false }],
    ["adhan", { ...settings.adhan, volume: 50 }],
    ["desktop", { ...settings.desktop, startHidden: false }],
  ] as const)("names a single %s change", (key, value) => {
    expect(savedSettingsTitle(settings, { ...settings, [key]: value })).toBe(
      {
        location: "Location saved",
        calculation: "Prayer times saved",
        notifications: "Reminders saved",
        adhan: "Adhan saved",
        desktop: "App settings saved",
      }[key],
    );
  });

  test("falls back to a generic title when several groups change", () => {
    expect(
      savedSettingsTitle(settings, {
        ...settings,
        location: { ...settings.location, label: "Bandung, Indonesia" },
        desktop: { ...settings.desktop, startHidden: false },
      }),
    ).toBe("Settings saved");
  });

  test("falls back to a generic title when nothing changed", () => {
    expect(savedSettingsTitle(settings, settings)).toBe("Settings saved");
  });
});
