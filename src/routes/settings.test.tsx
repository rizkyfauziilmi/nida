import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SettingsProvider } from "@/app/settings-context";
import { ThemeProvider } from "@/components/theme-provider";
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
};

function renderSettings(overrides?: {
  reconfigure?: () => void;
  reset?: () => Promise<void>;
}) {
  const reconfigure = overrides?.reconfigure ?? vi.fn();
  const reset =
    overrides?.reset ?? vi.fn<() => Promise<void>>(async () => undefined);

  render(
    <ThemeProvider>
      <SettingsProvider value={{ settings, reconfigure, reset }}>
        <SettingsRoute />
      </SettingsProvider>
    </ThemeProvider>,
  );

  return { reconfigure, reset };
}

beforeEach(() => {
  mockIPC((command, payload) => {
    if (command === "get_launch_at_login") {
      return false;
    }

    if (command === "set_launch_at_login") {
      return (payload as { enabled: boolean }).enabled;
    }

    return null;
  });
});

afterEach(() => {
  clearMocks();
  cleanup();
  localStorage.clear();
});

describe("SettingsRoute", () => {
  test("summarizes the saved location and calculation", () => {
    renderSettings();

    expect(screen.getByText("Jakarta, Indonesia")).toBeInTheDocument();
    expect(screen.getByText("-6.2146, 106.8451")).toBeInTheDocument();
    expect(screen.getByText("Muslim World League")).toBeInTheDocument();
    expect(screen.getByText("Shafi'i")).toBeInTheDocument();
    expect(screen.getByText("Nearest minute")).toBeInTheDocument();
    expect(screen.getByText("Fajr -2 min, Isha +3 min")).toBeInTheDocument();
  });

  test("starts reconfigure from the change setup button", async () => {
    const user = userEvent.setup();
    const { reconfigure } = renderSettings();

    await user.click(screen.getByRole("button", { name: "Change setup" }));

    expect(reconfigure).toHaveBeenCalledTimes(1);
  });

  test("toggles launch at login", async () => {
    const user = userEvent.setup();
    renderSettings();

    const toggle = await screen.findByRole("switch", {
      name: "Launch at login",
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);

    await waitFor(() => {
      expect(toggle).toHaveAttribute("aria-checked", "true");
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
