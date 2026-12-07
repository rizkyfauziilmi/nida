import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SettingsProvider } from "@/app/settings-context";
import { ThemeProvider } from "@/components/theme-provider";
import { toast } from "@/components/ui/toast";
import type { AppSettings } from "@/lib/settings";
import { SettingsRoute } from "./settings";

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
      fajr: -2,
      sunrise: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 3,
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
  desktop: {
    startHidden: true,
    closeBehavior: "minimizeToTray",
  },
};

function renderSettings(overrides?: {
  save?: (next: AppSettings) => Promise<AppSettings>;
  reset?: () => Promise<void>;
  settings?: AppSettings;
}) {
  const save =
    overrides?.save ??
    vi.fn<(next: AppSettings) => Promise<AppSettings>>(async (next) => next);
  const reset =
    overrides?.reset ?? vi.fn<() => Promise<void>>(async () => undefined);

  render(
    <ThemeProvider>
      <SettingsProvider
        value={{ settings: overrides?.settings ?? settings, save, reset }}
      >
        <SettingsRoute />
      </SettingsProvider>
    </ThemeProvider>,
  );

  return { save, reset };
}

const ipcCalls: { command: string; payload: unknown }[] = [];

beforeEach(() => {
  ipcCalls.length = 0;
  mockIPC((command, payload) => {
    ipcCalls.push({ command, payload });
    if (command === "get_launch_at_login") {
      return false;
    }

    if (command === "set_launch_at_login") {
      return (payload as { enabled: boolean }).enabled;
    }

    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }

    if (command === "adhan_playing") {
      return false;
    }

    return null;
  });
});

afterEach(() => {
  clearMocks();
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("SettingsRoute", () => {
  test("shows editable location and calculation settings without setup access", () => {
    renderSettings();

    expect(screen.getAllByText("Jakarta, Indonesia").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("tab", { name: "Coordinates" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Calculation method" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Asr calculation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "High latitude rule" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Polar day/night estimation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Rounding" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nida's default and a common choice worldwide."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The standard Asr calculation, used by most schools."),
    ).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Fajr (min)" })).toHaveValue(
      -2,
    );
    expect(
      screen.getByRole("switch", { name: "Prayer notifications" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("switch", { name: "Pre-reminder" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("combobox", { name: "Reminder time before prayer" }),
    ).toHaveTextContent("10 minutes");
    expect(
      screen.queryByRole("button", { name: "Change setup" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save changes" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Discard changes" }),
    ).not.toBeInTheDocument();
  });

  test("saves rounding and custom calculation angles with calculation toast", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const { save } = renderSettings();

    await user.click(screen.getByRole("combobox", { name: "Rounding" }));
    await user.click(await screen.findByRole("option", { name: "Round up" }));
    await user.click(
      screen.getByRole("combobox", { name: "Calculation method" }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Custom angles" }),
    );

    await user.type(
      screen.getByRole("spinbutton", { name: "Fajr angle" }),
      "19.5",
    );
    await user.type(
      screen.getByRole("spinbutton", { name: "Isha angle" }),
      "17.5",
    );

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        calculation: {
          ...settings.calculation,
          method: "other",
          rounding: "up",
          customAngles: { fajr: 19.5, isha: 17.5 },
        },
      });
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-calculation-feedback",
          title: "Calculation settings saved",
          type: "success",
        }),
      );
    });
  });

  test("auto-saves notification changes and reports success in a toast", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const { save } = renderSettings();

    await user.click(
      screen.getByRole("combobox", { name: "Reminder time before prayer" }),
    );
    await user.click(await screen.findByRole("option", { name: "15 minutes" }));
    await user.click(screen.getByRole("switch", { name: "Pre-reminder" }));
    expect(
      screen.getByRole("combobox", { name: "Reminder time before prayer" }),
    ).toBeDisabled();
    await user.click(
      screen.getByRole("switch", { name: "Prayer notifications" }),
    );
    expect(
      screen.getByRole("switch", { name: "Pre-reminder" }),
    ).toHaveAttribute("aria-disabled", "true");

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        notifications: {
          enabled: false,
          preReminderEnabled: false,
          preReminderMinutes: 15,
        },
      });
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-notifications-feedback",
          title: "Notification settings saved",
          type: "success",
        }),
      );
    });
  });

  test("keeps Adhan independent and auto-saves volume and prayer mutes", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings();

    expect(screen.getByRole("switch", { name: "Play Adhan" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await user.click(
      screen.getByRole("switch", { name: "Prayer notifications" }),
    );
    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));
    await user.click(screen.getByRole("switch", { name: "Fajr" }));
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: "42" },
    });

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        notifications: { ...settings.notifications, enabled: false },
        adhan: {
          enabled: true,
          volume: 42,
          mutedPrayers: ["fajr"],
        },
      });
    });
  });

  test("disables Adhan controls while playback is off", async () => {
    const user = userEvent.setup();
    renderSettings();

    expect(screen.getByRole("slider", { name: "Volume" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Preview Adhan" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Stop audio" })).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Fajr" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));

    expect(screen.getByRole("slider", { name: "Volume" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Preview Adhan" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Stop audio" })).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Fajr" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  test("disables preview while audio plays and stop while it is idle", async () => {
    mockIPC((command) => {
      if (command === "adhan_playing") {
        return true;
      }

      if (command === "get_launch_at_login") {
        return false;
      }

      return null;
    });

    renderSettings({
      settings: { ...settings, adhan: { ...settings.adhan, enabled: true } },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Preview Adhan" }),
      ).toBeDisabled();
    });
    expect(screen.getByRole("button", { name: "Stop audio" })).toBeEnabled();
  });

  test("plays and stops the local preview through typed desktop commands", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));
    await user.click(screen.getByRole("button", { name: "Preview Adhan" }));
    await waitFor(() => {
      expect(ipcCalls).toContainEqual({
        command: "preview_adhan",
        payload: { volume: 70 },
      });
    });

    await user.click(screen.getByRole("button", { name: "Stop audio" }));
    await waitFor(() => {
      expect(ipcCalls).toContainEqual({ command: "stop_adhan", payload: {} });
    });
  });

  test("saves edited calculation and manual location settings", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const { save } = renderSettings();

    await user.clear(screen.getByRole("spinbutton", { name: "Fajr (min)" }));
    await user.type(
      screen.getByRole("spinbutton", { name: "Fajr (min)" }),
      "5",
    );
    await user.click(screen.getByRole("tab", { name: "Coordinates" }));

    const latitude = await screen.findByRole("textbox", { name: "Latitude" });
    const longitude = screen.getByRole("textbox", { name: "Longitude" });
    expect(latitude).toHaveValue("-6.21462");
    expect(longitude).toHaveValue("106.84513");

    await user.clear(latitude);
    await user.type(latitude, "-6.2");
    await user.click(
      screen.getByRole("button", { name: "Use these coordinates" }),
    );

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        location: {
          cityId: null,
          label: "Custom location (-6.2000, 106.8451)",
          latitude: -6.2,
          longitude: 106.84513,
          timezone: "Asia/Jakarta",
        },
        calculation: {
          ...settings.calculation,
          adjustmentsMinutes: {
            ...settings.calculation.adjustmentsMinutes,
            fajr: 5,
          },
        },
      });
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-location-feedback",
          title: "Location saved",
          type: "success",
        }),
      );
    });
  });

  test("shows a save error in a toast and keeps the edited value", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const save = vi.fn<(next: AppSettings) => Promise<AppSettings>>(
      async () => {
        throw new Error("Could not write settings");
      },
    );
    renderSettings({ save });

    await user.clear(screen.getByRole("spinbutton", { name: "Fajr (min)" }));
    await user.type(
      screen.getByRole("spinbutton", { name: "Fajr (min)" }),
      "4",
    );

    await waitFor(() => {
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-calculation-feedback",
          title: "Calculation settings could not be saved",
          description: "Could not write settings",
          type: "error",
        }),
      );
    });
    expect(screen.getByRole("spinbutton", { name: "Fajr (min)" })).toHaveValue(
      4,
    );
  });

  test("saves startup and close behavior preferences", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const { save } = renderSettings();

    const startHidden = screen.getByRole("switch", {
      name: "Start hidden in the system tray",
    });
    expect(startHidden).toHaveAttribute("aria-checked", "true");
    await user.click(startHidden);

    const closeBehavior = screen.getByRole("combobox", {
      name: "When closing the window",
    });
    expect(closeBehavior).toHaveTextContent("Minimize to tray");
    await user.click(closeBehavior);
    await user.click(
      await screen.findByRole("option", { name: "Quit Application" }),
    );

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        desktop: {
          startHidden: false,
          closeBehavior: "quitApplication",
        },
      });
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-startup-feedback",
          title: "Startup settings saved",
          type: "success",
        }),
      );
    });
  });

  test("toggles launch at login with startup toast", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    renderSettings();

    const toggle = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);

    await waitFor(() => {
      expect(toggle).toHaveAttribute("aria-checked", "true");
      expect(addToast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "settings-startup-feedback",
          title: "Startup preference saved",
          type: "success",
        }),
      );
    });
  });

  test("asks for confirmation before resetting", async () => {
    const user = userEvent.setup();
    const { reset } = renderSettings();

    await user.click(screen.getByRole("button", { name: "Reset Nida" }));
    expect(
      screen.getByRole("heading", { name: "Reset Nida?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
