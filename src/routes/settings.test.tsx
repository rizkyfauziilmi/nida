import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SettingsProvider } from "@/app/settings-context";
import { ThemeProvider } from "@/components/theme-provider";
import { toast } from "@/components/ui/toast";
import type { AppSettings } from "@/lib/ipc/settings";
import { SettingsRoute } from "@/routes/settings";
import { renderWithQuery } from "@/test/render";

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(async () => () => undefined),
}));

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

function renderSettings({
  section = "location",
  save: saveOverride,
  reset: resetOverride,
  settings: settingsOverride,
}: {
  section?: string;
  save?: (next: AppSettings) => Promise<AppSettings>;
  reset?: () => Promise<void>;
  settings?: AppSettings;
} = {}) {
  const save =
    saveOverride ??
    vi.fn<(next: AppSettings) => Promise<AppSettings>>(async (next) => next);
  const reset =
    resetOverride ?? vi.fn<() => Promise<void>>(async () => undefined);

  renderWithQuery(
    <MemoryRouter initialEntries={[`/settings?section=${section}`]}>
      <ThemeProvider>
        <SettingsProvider
          value={{ settings: settingsOverride ?? settings, save, reset }}
        >
          <SettingsRoute />
        </SettingsProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );

  return { save, reset };
}

const ipcCalls: { command: string; payload: unknown }[] = [];
let pickResult: string | null = null;

beforeEach(() => {
  ipcCalls.length = 0;
  pickResult = null;
  mockIPC((command, payload) => {
    ipcCalls.push({ command, payload });
    if (command === "pick_adhan_sound") {
      return pickResult;
    }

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

    if (command === "list_logs") {
      return [];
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
  test("shows the saved location before editing and no setup or manual save controls", () => {
    renderSettings();

    expect(screen.getAllByText("Jakarta, Indonesia").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Change location" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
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

  test("shows calculation essentials and reveals advanced options on request", async () => {
    const user = userEvent.setup();
    renderSettings({ section: "calculation" });

    expect(
      screen.getByRole("combobox", { name: "Calculation method" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Asr calculation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "High latitude rule" }),
    ).toBeInTheDocument();

    await user.click(screen.getByText("Advanced calculation"));

    expect(
      screen.getByRole("combobox", { name: "Polar day/night estimation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Rounding" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Fajr (min)" })).toHaveValue(
      -2,
    );
  });

  test("auto-saves a rounding change and reports the saved state", async () => {
    const user = userEvent.setup();
    const promiseToast = vi.spyOn(toast, "promise");
    const { save } = renderSettings({ section: "calculation" });

    await user.click(screen.getByText("Advanced calculation"));
    await user.click(screen.getByRole("combobox", { name: "Rounding" }));
    await user.click(await screen.findByRole("option", { name: "Round up" }));

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        calculation: { ...settings.calculation, rounding: "up" },
      });
    });
    await waitFor(() => expect(promiseToast).toHaveBeenCalled());
    expect(promiseToast).toHaveBeenCalledWith(
      expect.any(Promise),
      expect.objectContaining({
        loading: expect.objectContaining({
          id: "settings-save",
          title: "Saving settings…",
        }),
        success: expect.any(Function),
        error: expect.any(Function),
      }),
    );
  });

  test("blocks custom angles until both values are valid", async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const { save } = renderSettings({ section: "calculation" });

    await user.click(
      screen.getByRole("combobox", { name: "Calculation method" }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Custom angles" }),
    );

    await waitFor(() => {
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "settings-save",
          title: "Calculation not saved",
          type: "warning",
        }),
      );
    });
    expect(save).not.toHaveBeenCalled();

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
          customAngles: { fajr: 19.5, isha: 17.5 },
        },
      });
    });
  });

  test("auto-saves notification changes", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings({ section: "reminders" });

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

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        notifications: {
          enabled: false,
          preReminderEnabled: false,
          preReminderMinutes: 15,
          endReminderEnabled: false,
          endReminderMinutes: 10,
        },
      });
    });
  });

  test("keeps Adhan independent and auto-saves volume and prayer mutes", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings({ section: "adhan" });

    expect(screen.getByRole("switch", { name: "Play Adhan" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));
    await user.click(screen.getByRole("switch", { name: "Pause other media" }));
    await user.click(screen.getByRole("switch", { name: "Fajr" }));
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: "42" },
    });

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        adhan: {
          enabled: true,
          fadeIn: true,
          pauseMedia: true,
          customSound: null,
          volume: 42,
          mutedPrayers: ["fajr"],
        },
      });
    });
  });

  test("disables Adhan controls while playback is off", async () => {
    const user = userEvent.setup();
    renderSettings({ section: "adhan" });

    expect(screen.getByRole("slider", { name: "Volume" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Preview Adhan" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Stop audio" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Fajr" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByRole("switch", { name: "Pause other media" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("switch", { name: "Fade in" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));

    expect(screen.getByRole("slider", { name: "Volume" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Preview Adhan" })).toBeEnabled();
    expect(
      screen.getByRole("switch", { name: "Pause other media" }),
    ).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("switch", { name: "Fajr" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  test("switches the single preview button to stop while audio plays", async () => {
    mockIPC((command) => {
      if (command === "adhan_playing") {
        return true;
      }

      if (command === "list_logs") {
        return [];
      }

      if (command === "get_launch_at_login") {
        return false;
      }

      return null;
    });

    renderSettings({
      section: "adhan",
      settings: { ...settings, adhan: { ...settings.adhan, enabled: true } },
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Stop audio" })).toBeEnabled();
    });
    expect(
      screen.queryByRole("button", { name: "Preview Adhan" }),
    ).not.toBeInTheDocument();
  });

  test("plays and stops the local preview through typed desktop commands", async () => {
    const user = userEvent.setup();
    renderSettings({ section: "adhan" });

    await user.click(screen.getByRole("switch", { name: "Play Adhan" }));
    await user.click(screen.getByRole("button", { name: "Preview Adhan" }));
    await waitFor(() => {
      expect(ipcCalls).toContainEqual({
        command: "preview_adhan",
        payload: { volume: 70, sound: null, fadeIn: true },
      });
    });

    await user.click(screen.getByRole("button", { name: "Stop audio" }));
    await waitFor(() => {
      expect(ipcCalls).toContainEqual({ command: "stop_adhan", payload: {} });
    });
  });

  test("saves the fade-in toggle and previews without it", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings({
      section: "adhan",
      settings: {
        ...settings,
        adhan: { ...settings.adhan, enabled: true },
      },
    });

    await user.click(screen.getByRole("switch", { name: "Fade in" }));
    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        adhan: { ...settings.adhan, enabled: true, fadeIn: false },
      });
    });

    await user.click(screen.getByRole("button", { name: "Preview Adhan" }));
    await waitFor(() => {
      expect(ipcCalls).toContainEqual({
        command: "preview_adhan",
        payload: { volume: 70, sound: null, fadeIn: false },
      });
    });
  });

  test("imports a custom recording and saves its stored file name", async () => {
    const user = userEvent.setup();
    pickResult = "adhan-custom.mp3";
    const enabledSettings: AppSettings = {
      ...settings,
      adhan: { ...settings.adhan, enabled: true },
    };
    const { save } = renderSettings({
      section: "adhan",
      settings: enabledSettings,
    });

    await user.click(screen.getByRole("button", { name: "Choose file" }));

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...enabledSettings,
        adhan: {
          ...enabledSettings.adhan,
          customSound: "adhan-custom.mp3",
        },
      });
    });
  });

  test("restores the bundled Adhan and deletes the imported file", async () => {
    const user = userEvent.setup();
    const customSettings: AppSettings = {
      ...settings,
      adhan: {
        ...settings.adhan,
        enabled: true,
        customSound: "adhan-custom.ogg",
      },
    };
    const { save } = renderSettings({
      section: "adhan",
      settings: customSettings,
    });

    expect(screen.getByText("adhan-custom.ogg")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Use bundled" }));

    expect(ipcCalls).toContainEqual({
      command: "clear_adhan_sound",
      payload: {},
    });
    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...customSettings,
        adhan: { ...customSettings.adhan, customSound: null },
      });
    });
  });

  test("keeps the current location when editing is cancelled", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Change location" }));
    expect(
      screen.getByRole("tab", { name: "Search city" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.getByRole("button", { name: "Change location" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Jakarta, Indonesia").length).toBeGreaterThan(0);
  });

  test("saves a manually entered location and calculation adjustments", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings();

    await user.click(screen.getByRole("button", { name: "Change location" }));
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
      });
    });
  });

  test("reports a save error by toast and keeps the edited value", async () => {
    const user = userEvent.setup();
    const promiseToast = vi.spyOn(toast, "promise");
    const save = vi.fn<(next: AppSettings) => Promise<AppSettings>>(
      async () => {
        throw new Error("Could not write settings");
      },
    );
    renderSettings({ section: "calculation", save });

    await user.click(screen.getByText("Advanced calculation"));
    await user.click(screen.getByRole("combobox", { name: "Rounding" }));
    await user.click(await screen.findByRole("option", { name: "Round up" }));

    await waitFor(() => expect(promiseToast).toHaveBeenCalled());
    expect(promiseToast).toHaveBeenCalledWith(
      expect.any(Promise),
      expect.objectContaining({
        loading: expect.objectContaining({ id: "settings-save" }),
        error: expect.any(Function),
      }),
    );
    expect(
      screen.getByRole("combobox", { name: "Rounding" }),
    ).toHaveTextContent("Round up");
  });

  test("saves close behavior and allows start hidden when launch at login is off", async () => {
    const user = userEvent.setup();
    const { save } = renderSettings({ section: "app" });

    const launch = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    expect(launch).toHaveAttribute("aria-checked", "false");
    const startHidden = screen.getByRole("switch", {
      name: "Start hidden in the system tray",
    });
    expect(startHidden).not.toBeDisabled();

    await user.click(startHidden);

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        desktop: {
          startHidden: false,
          closeBehavior: "minimizeToTray",
        },
      });
    });

    const closeBehavior = screen.getByRole("combobox", {
      name: "When closing the window",
    });
    expect(closeBehavior).toHaveTextContent("Minimize to tray");
    await user.click(closeBehavior);
    await user.click(
      await screen.findByRole("option", { name: "Quit application" }),
    );

    await waitFor(() => {
      expect(save).toHaveBeenLastCalledWith({
        ...settings,
        desktop: {
          startHidden: false,
          closeBehavior: "quitApplication",
        },
      });
    });
  });

  test("toggles launch at login through the OS integration", async () => {
    const user = userEvent.setup();
    const promiseToast = vi.spyOn(toast, "promise");
    renderSettings({ section: "app" });

    const toggle = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    await user.click(toggle);

    await waitFor(() => {
      expect(toggle).toHaveAttribute("aria-checked", "true");
    });
    expect(ipcCalls).toContainEqual({
      command: "set_launch_at_login",
      payload: { enabled: true },
    });
    expect(promiseToast).toHaveBeenCalledWith(
      expect.any(Promise),
      expect.objectContaining({
        loading: expect.objectContaining({ id: "settings-save" }),
        success: expect.any(Function),
      }),
    );
  });

  test("reports the disabled state when launch at login is turned off", async () => {
    const user = userEvent.setup();
    const promiseToast = vi.spyOn(toast, "promise");
    mockIPC((command, payload) => {
      if (command === "get_launch_at_login") {
        return true;
      }

      if (command === "set_launch_at_login") {
        return (payload as { enabled: boolean }).enabled;
      }

      if (command === "list_logs") {
        return [];
      }

      return null;
    });
    renderSettings({ section: "app" });

    const toggle = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    await user.click(toggle);

    await waitFor(() => {
      expect(toggle).toHaveAttribute("aria-checked", "false");
    });
    expect(promiseToast).toHaveBeenCalledWith(
      expect.any(Promise),
      expect.objectContaining({
        loading: expect.objectContaining({ id: "settings-save" }),
        success: expect.any(Function),
      }),
    );
  });

  test("reports a launch at login failure and keeps the OS state", async () => {
    const user = userEvent.setup();
    const promiseToast = vi.spyOn(toast, "promise");
    mockIPC((command) => {
      if (command === "get_launch_at_login") {
        return false;
      }

      if (command === "set_launch_at_login") {
        throw new Error("Could not write autostart entry");
      }

      if (command === "list_logs") {
        return [];
      }

      return null;
    });
    renderSettings({ section: "app" });

    const toggle = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    await user.click(toggle);

    await waitFor(() => expect(promiseToast).toHaveBeenCalled());
    expect(promiseToast).toHaveBeenCalledWith(
      expect.any(Promise),
      expect.objectContaining({
        loading: expect.objectContaining({ id: "settings-save" }),
        error: expect.any(Function),
      }),
    );
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  test("shows the Nida license and links to credits from About", () => {
    renderSettings({ section: "about" });

    expect(
      screen.getByText(
        "Nida is under the PolyForm Noncommercial License 1.0.0",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View credits" })).toHaveAttribute(
      "href",
      "/credits",
    );
  });

  test("opens bug reports from About with logs after confirmation", async () => {
    const user = userEvent.setup();
    renderSettings({ section: "about" });

    await user.click(screen.getByRole("button", { name: "Report a Bug" }));
    expect(
      screen.getByRole("heading", {
        name: "Include diagnostics in GitHub draft?",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create Issue" }));

    await waitFor(() => {
      expect(ipcCalls).toContainEqual({
        command: "open_issue_report",
        payload: { kind: "bug", includeLogs: true },
      });
    });
  });

  test("opens the feature request template from About", async () => {
    const user = userEvent.setup();
    renderSettings({ section: "about" });

    await user.click(screen.getByRole("button", { name: "Request a feature" }));

    await waitFor(() => {
      expect(ipcCalls).toContainEqual({
        command: "open_issue_report",
        payload: { kind: "feature", includeLogs: false },
      });
    });
  });

  test("asks for confirmation before resetting", async () => {
    const user = userEvent.setup();
    const { reset } = renderSettings({ section: "about" });

    await user.click(screen.getByRole("button", { name: "Reset Nida" }));
    expect(
      screen.getByRole("heading", { name: "Reset Nida?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
