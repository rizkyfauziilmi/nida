import { describe, expect, test } from "vitest";
import { savedSettingsTitle } from "@/lib/domain/settings";
import { en } from "@/lib/i18n/en";
import type { AppSettings } from "@/lib/ipc/settings";

const settings: AppSettings = {
  language: "en",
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
    endReminderEnabled: false,
    endReminderMinutes: 10,
  },
  adhan: {
    enabled: false,
    fadeIn: true,
    pauseMedia: false,
    customSound: null,
    volume: 70,
    mutedPrayers: [],
  },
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
    const titles = {
      location: "Location changed to Bandung, Indonesia",
      calculation: "Fajr adjustment changed to +2 minutes",
      notifications: "Prayer notifications disabled",
      adhan: "Adhan volume changed to 50%",
      desktop: "Start hidden in the system tray disabled",
    };
    expect(
      savedSettingsTitle(settings, { ...settings, [key]: value }, en),
    ).toBe(titles[key]);
  });

  test("names a fade-in change instead of the generic save message", () => {
    expect(
      savedSettingsTitle(
        settings,
        { ...settings, adhan: { ...settings.adhan, fadeIn: false } },
        en,
      ),
    ).toBe("Fade in disabled");
  });

  test("names a custom Adhan recording and its removal", () => {
    const custom = {
      ...settings,
      adhan: { ...settings.adhan, customSound: "adhan-custom.ogg" },
    };

    expect(savedSettingsTitle(settings, custom, en)).toBe(
      "Adhan sound changed to a custom recording",
    );
    expect(savedSettingsTitle(custom, settings, en)).toBe(
      "Bundled Adhan sound restored",
    );
  });

  test("names individual settings within the same group", () => {
    expect(
      savedSettingsTitle(
        settings,
        {
          ...settings,
          notifications: { ...settings.notifications, preReminderMinutes: 15 },
        },
        en,
      ),
    ).toBe("Reminder time changed to 15 minutes before prayer");
  });

  test("names end-of-time reminder changes", () => {
    expect(
      savedSettingsTitle(
        settings,
        {
          ...settings,
          notifications: {
            ...settings.notifications,
            endReminderEnabled: true,
            endReminderMinutes: 15,
          },
        },
        en,
      ),
    ).toBe(
      "End-of-time reminder enabled; End-of-time reminder changed to 15 minutes before the window closes",
    );
  });

  test("describes each setting when several settings change", () => {
    expect(
      savedSettingsTitle(
        settings,
        {
          ...settings,
          location: { ...settings.location, label: "Bandung, Indonesia" },
          desktop: { ...settings.desktop, startHidden: false },
        },
        en,
      ),
    ).toBe(
      "Location changed to Bandung, Indonesia; Start hidden in the system tray disabled",
    );
  });

  test("describes switch states and changed values", () => {
    expect(
      savedSettingsTitle(
        settings,
        {
          ...settings,
          adhan: { ...settings.adhan, enabled: true, volume: 60 },
        },
        en,
      ),
    ).toBe("Play Adhan enabled; Adhan volume changed to 60%");
  });

  test("falls back to a generic title when nothing changed", () => {
    expect(savedSettingsTitle(settings, settings, en)).toBe("Settings saved");
  });
});

describe("savedSettingsTitle language change", () => {
  test("names the language field", () => {
    expect(
      savedSettingsTitle(settings, { ...settings, language: "id" }, en),
    ).toBe("Language changed to Bahasa Indonesia");
  });
});
