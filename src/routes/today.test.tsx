import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SettingsProvider } from "@/app/settings-context";
import { toast } from "@/components/ui/toast";
import type { PrayerTimesResponse } from "@/lib/ipc/prayer";
import type { AppSettings } from "@/lib/ipc/settings";
import { TodayRoute } from "@/routes/today";
import { renderWithQuery } from "@/test/render";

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
    rounding: null,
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
  notes: [{ code: "estimated" }],
};

afterEach(() => {
  cleanup();
  clearMocks();
});

function renderToday() {
  renderWithQuery(
    <MemoryRouter>
      <SettingsProvider
        value={{
          settings,
          save: vi.fn(async (next) => next),
          reset: vi.fn().mockResolvedValue(undefined),
        }}
      >
        <TodayRoute />
      </SettingsProvider>
    </MemoryRouter>,
  );
}

describe("TodayRoute", () => {
  test("shows the next prayer and its countdown", async () => {
    vi.spyOn(Date, "now").mockReturnValue(nowMs);
    const calls: unknown[] = [];

    mockIPC((command, args) => {
      if (command === "get_prayer_times") {
        calls.push(args);
        return response;
      }

      if (command === "get_qibla_direction") {
        return { bearingDegrees: 295.154 };
      }

      if (command === "adhan_playing") {
        return false;
      }
    });

    renderToday();

    expect(await screen.findByText("Next prayer")).toBeInTheDocument();
    expect(screen.getAllByText("Dhuhr").length).toBeGreaterThan(0);
    expect(screen.getByText("in 4h 55m")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Some times are estimated because the sun does not reach the required angle at this latitude on this date.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Estimated")).toBeInTheDocument();
    expect(
      await screen.findByRole("img", {
        name: "Qibla is 295 degrees from true north",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("295°")).toBeInTheDocument();
    expect(screen.getByText("NW · from true north")).toBeInTheDocument();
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

  test("shows tomorrow's Fajr after the last prayer", async () => {
    const afterIsha = Date.parse("2026-12-06T13:00:00Z");
    vi.spyOn(Date, "now").mockReturnValue(afterIsha);
    const requests: string[] = [];
    const tomorrow: PrayerTimesResponse = {
      ...response,
      date: "2026-12-07",
      times: [
        {
          prayer: "fajr",
          local: "2026-12-07T04:18:00+07:00",
          utc: "2026-12-06T21:18:00Z",
          epochMs: Date.parse("2026-12-07T04:18:00+07:00"),
          status: "actual",
        },
      ],
      notes: [],
    };

    mockIPC((command, args) => {
      if (command === "get_prayer_times") {
        const request = (args as { request: { date: string } }).request;
        requests.push(request.date);
        return request.date === response.date ? response : tomorrow;
      }

      if (command === "adhan_playing") {
        return false;
      }

      if (command === "get_qibla_direction") {
        return { bearingDegrees: 295.154 };
      }
    });

    renderToday();

    expect((await screen.findAllByText("Tomorrow")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Fajr").length).toBeGreaterThan(0);
    expect(screen.getByText("in 8h 18m")).toBeInTheDocument();
    expect(requests).toEqual([response.date, tomorrow.date]);
  });

  test("stops Adhan from the status strip", async () => {
    const user = userEvent.setup();
    vi.spyOn(Date, "now").mockReturnValue(nowMs);
    const ipcCalls: string[] = [];

    mockIPC((command) => {
      if (command === "get_prayer_times") {
        return response;
      }

      if (command === "adhan_playing") {
        return true;
      }

      if (command === "stop_adhan") {
        ipcCalls.push(command);
        return null;
      }

      if (command === "get_qibla_direction") {
        return { bearingDegrees: 295.154 };
      }
    });

    renderToday();

    await user.click(await screen.findByRole("button", { name: "Stop Adhan" }));

    await waitFor(() => {
      expect(ipcCalls).toContain("stop_adhan");
      expect(
        screen.queryByRole("button", { name: "Stop Adhan" }),
      ).not.toBeInTheDocument();
    });
  });

  test("reports a failed Adhan stop by toast", async () => {
    const user = userEvent.setup();
    vi.spyOn(Date, "now").mockReturnValue(nowMs);
    const addToast = vi.spyOn(toast, "add");

    mockIPC((command) => {
      if (command === "get_prayer_times") {
        return response;
      }

      if (command === "adhan_playing") {
        return true;
      }

      if (command === "stop_adhan") {
        throw new Error("Audio device unavailable.");
      }

      if (command === "get_qibla_direction") {
        return { bearingDegrees: 295.154 };
      }
    });

    renderToday();

    await user.click(await screen.findByRole("button", { name: "Stop Adhan" }));

    await waitFor(() => {
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Could not stop the Adhan",
          type: "error",
          description: expect.stringContaining("Audio device unavailable."),
        }),
      );
    });
  });

  test("keeps prayer times usable when the qibla direction fails", async () => {
    vi.spyOn(Date, "now").mockReturnValue(nowMs);

    mockIPC((command) => {
      if (command === "get_prayer_times") {
        return response;
      }

      if (command === "get_qibla_direction") {
        throw new Error("Latitude is out of range.");
      }

      if (command === "adhan_playing") {
        return false;
      }
    });

    renderToday();

    expect(
      await screen.findByText("Qibla direction could not be calculated"),
    ).toBeInTheDocument();
    expect(screen.getByText("Latitude is out of range.")).toBeInTheDocument();
    expect(screen.getAllByText("Dhuhr").length).toBeGreaterThan(0);
  });
});
