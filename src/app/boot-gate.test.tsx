import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "vitest";
import { BootGate } from "@/app/boot-gate";
import { ThemeProvider } from "@/components/theme-provider";
import type { AppSettings } from "@/lib/ipc/settings";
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

const emptyPrayerTimes = {
  date: "2026-12-06",
  timezone: "Asia/Jakarta",
  method: "muslimWorldLeague",
  madhab: "shafi",
  times: [],
  notes: [],
};

function mockBackend(overrides: {
  getSettings?: () => unknown;
  getPrayerTimes?: () => unknown;
  searchCities?: () => unknown;
  setLaunchAtLogin?: () => unknown;
}) {
  mockIPC((command) => {
    if (command === "get_settings") {
      return overrides.getSettings?.() ?? null;
    }

    if (command === "get_prayer_times") {
      return overrides.getPrayerTimes?.() ?? emptyPrayerTimes;
    }

    if (command === "search_cities") {
      return overrides.searchCities?.() ?? { cities: [], total: 0 };
    }

    if (command === "set_launch_at_login") {
      return overrides.setLaunchAtLogin?.() ?? true;
    }

    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }

    if (command === "list_logs") {
      return [];
    }

    if (command === "save_settings") {
      return settings;
    }

    if (command === "reset_settings") {
      return null;
    }

    if (command === "adhan_playing") {
      return false;
    }

    if (command === "get_launch_at_login") {
      return false;
    }

    return undefined;
  });
}

afterEach(() => {
  cleanup();
  clearMocks();
  localStorage.clear();
});

function renderBootGate() {
  renderWithQuery(
    <ThemeProvider>
      <BootGate />
    </ThemeProvider>,
  );
}

describe("BootGate", () => {
  test("starts onboarding when no settings are saved", async () => {
    mockBackend({});

    renderBootGate();

    expect(
      await screen.findByRole("heading", { name: "Welcome to Nida" }),
    ).toBeInTheDocument();
  });

  test("opens the app shell for saved settings", async () => {
    mockBackend({ getSettings: () => settings });

    renderBootGate();

    expect(
      await screen.findByRole("heading", { name: "Jakarta, Indonesia" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument();
  });

  test("enables launch at login after first setup", async () => {
    const user = userEvent.setup();
    let launchAtLogin = false;
    mockIPC((command, payload) => {
      if (command === "get_settings") return null;
      if (command === "search_cities") {
        return {
          cities: [
            {
              id: 1_642_911,
              name: "Jakarta",
              asciiname: "Jakarta",
              countryCode: "ID",
              countryName: "Indonesia",
              admin1: "Jakarta",
              latitude: -6.21462,
              longitude: 106.84513,
              timezone: "Asia/Jakarta",
              population: 8_540_121,
              capital: true,
            },
          ],
          total: 1,
        };
      }
      if (command === "list_timezones") return ["Asia/Jakarta", "UTC"];
      if (command === "get_prayer_times") return emptyPrayerTimes;
      if (command === "save_settings") return settings;
      if (command === "set_launch_at_login") {
        launchAtLogin = (payload as { enabled: boolean }).enabled;
        return launchAtLogin;
      }
      if (command === "adhan_playing") return false;
      return undefined;
    });

    renderBootGate();

    await user.click(await screen.findByRole("button", { name: /continue/i }));
    const citySearch = await screen.findByRole("combobox", {
      name: "Search city",
    });
    await user.click(citySearch);
    await user.click(await screen.findByRole("option", { name: /Jakarta/ }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: "Start Nida" }));

    expect(launchAtLogin).toBe(true);
  });

  test("finishes setup when launch at login is refused", async () => {
    const user = userEvent.setup();

    mockBackend({
      getSettings: () => null,
      searchCities: () => ({
        cities: [
          {
            id: 1_642_911,
            name: "Jakarta",
            asciiname: "Jakarta",
            countryCode: "ID",
            countryName: "Indonesia",
            admin1: "Jakarta",
            latitude: -6.21462,
            longitude: 106.84513,
            timezone: "Asia/Jakarta",
            population: 8_540_121,
            capital: true,
          },
        ],
        total: 1,
      }),
      setLaunchAtLogin: () =>
        Promise.reject({ code: "autostart", message: "login item refused" }),
    });

    renderBootGate();

    await user.click(await screen.findByRole("button", { name: /continue/i }));
    const citySearch = await screen.findByRole("combobox", {
      name: "Search city",
    });
    await user.click(citySearch);
    await user.click(await screen.findByRole("option", { name: /Jakarta/ }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: "Start Nida" }));

    expect(
      await screen.findByRole("heading", { name: "Jakarta, Indonesia" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Setup could not be saved"),
    ).not.toBeInTheDocument();
  });

  test("only returns to onboarding after Reset Nida", async () => {
    const user = userEvent.setup();

    mockBackend({ getSettings: () => settings });

    renderBootGate();

    await screen.findByRole("heading", { name: "Jakarta, Indonesia" });
    await user.click(screen.getByRole("link", { name: "Settings" }));
    await user.click(screen.getByRole("tab", { name: "About" }));
    expect(
      screen.queryByRole("button", { name: "Change setup" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset Nida" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(
      await screen.findByRole("heading", { name: "Welcome to Nida" }),
    ).toBeInTheDocument();
  });

  test("offers a reset for corrupt settings", async () => {
    const user = userEvent.setup();
    let resetCalled = false;

    mockIPC((command) => {
      if (command === "get_settings") {
        return Promise.reject({
          code: "corrupt",
          message: "settings could not be read",
        });
      }

      if (command === "reset_settings") {
        resetCalled = true;
        return null;
      }

      if (command === "search_cities") {
        return { cities: [], total: 0 };
      }

      if (command === "list_timezones") {
        return ["Asia/Jakarta", "UTC"];
      }

      return undefined;
    });

    renderBootGate();

    expect(
      await screen.findByRole("heading", { name: "Settings need attention" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Reset settings and continue" }),
    );

    expect(resetCalled).toBe(true);
    expect(
      await screen.findByRole("heading", { name: "Welcome to Nida" }),
    ).toBeInTheDocument();
  });

  test("retries after a storage error", async () => {
    const user = userEvent.setup();
    let attempts = 0;

    mockBackend({
      getSettings: () => {
        attempts += 1;

        if (attempts === 1) {
          throw { code: "storage", message: "The store is unavailable." };
        }

        return null;
      },
    });

    renderBootGate();

    expect(
      await screen.findByText("The store is unavailable."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Welcome to Nida" }),
    ).toBeInTheDocument();
  });
});
