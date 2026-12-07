import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SettingsProvider } from "@/app/settings-context";
import type { PrayerTimesResponse } from "@/lib/prayer";
import type { AppSettings } from "@/lib/settings";
import { TodayRoute } from "./today";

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
    rounding: null,
    customAngles: null,
  },
  notifications: {
    enabled: true,
    preReminderEnabled: true,
    preReminderMinutes: 10,
  },
  adhan: { enabled: false, volume: 70, mutedPrayers: [] },
  desktop: {
    startHidden: true,
    closeBehavior: "minimizeToTray",
  },
};

const nowMs = Date.parse("2026-12-06T00:00:00Z");

const response: PrayerTimesResponse = {
  date: "2026-12-06",
  timezone: "Asia/Jakarta",
  method: "muslimWorldLeague",
  madhab: "shafi",
  times: [
    {
      prayer: "fajr",
      local: "2026-12-06T04:20:00+07:00",
      utc: "2026-12-05T21:20:00Z",
      epochMs: Date.parse("2026-12-06T04:20:00+07:00"),
      status: "actual",
    },
    {
      prayer: "dhuhr",
      local: "2026-12-06T11:55:00+07:00",
      utc: "2026-12-06T04:55:00Z",
      epochMs: Date.parse("2026-12-06T11:55:00+07:00"),
      status: "actual",
    },
    {
      prayer: "isha",
      local: "2026-12-06T19:10:00+07:00",
      utc: "2026-12-06T12:10:00Z",
      epochMs: Date.parse("2026-12-06T19:10:00+07:00"),
      status: "estimated",
    },
  ],
  notes: ["Isha is estimated from the nearest latitude."],
};

afterEach(() => {
  cleanup();
  clearMocks();
});

describe("TodayRoute", () => {
  test("shows the next prayer and its countdown", async () => {
    vi.spyOn(Date, "now").mockReturnValue(nowMs);
    const calls: unknown[] = [];

    mockIPC((command, args) => {
      if (command === "get_prayer_times") {
        calls.push(args);
        return response;
      }
    });

    render(
      <SettingsProvider
        value={{
          settings,
          save: vi.fn(async (next) => next),
          reset: vi.fn().mockResolvedValue(undefined),
        }}
      >
        <TodayRoute />
      </SettingsProvider>,
    );

    expect(await screen.findByText("Next prayer")).toBeInTheDocument();
    expect(screen.getAllByText("Dhuhr").length).toBeGreaterThan(0);
    expect(screen.getByText("11:55 · in 4h 55m")).toBeInTheDocument();
    expect(
      screen.getByText("Isha is estimated from the nearest latitude."),
    ).toBeInTheDocument();
    expect(screen.getByText("Estimated")).toBeInTheDocument();
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      request: {
        date: "2026-12-06",
        latitude: settings.location.latitude,
        longitude: settings.location.longitude,
        timezone: "Asia/Jakarta",
      },
    });
  });
});
