import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { LocationStep } from "@/components/onboarding/location-step";
import { toast } from "@/components/ui/toast";
import type { City } from "@/lib/ipc/locations";
import type { LocationSelection } from "@/lib/ipc/settings";
import { renderWithQuery } from "@/test/render";

function mockTimezones() {
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    locale: "en-US",
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "Asia/Jakarta",
  } as Intl.ResolvedDateTimeFormatOptions);

  mockIPC((command, payload) => {
    ipcCalls.push({ command, payload });

    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }

    if (command === "search_cities") {
      return { cities: [], total: 0 };
    }

    return undefined;
  });
}

const ipcCalls: { command: string; payload: unknown }[] = [];

const jakarta: City = {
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
};

function stubGeolocation(
  getCurrentPosition: (
    success: PositionCallback,
    error: PositionErrorCallback,
  ) => void,
) {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition },
  });
}

afterEach(() => {
  ipcCalls.length = 0;
  cleanup();
  clearMocks();
  vi.restoreAllMocks();
});

describe("Manual location form", () => {
  test("shows field errors and blocks invalid submit", async () => {
    mockTimezones();

    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("tab", { name: "Coordinates" }));
    await user.click(
      screen.getByRole("button", { name: "Use these coordinates" }),
    );

    expect(screen.getByText("Latitude is required.")).toBeInTheDocument();
    expect(screen.getByText("Longitude is required.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("submits valid manual coordinates", async () => {
    mockTimezones();

    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("tab", { name: "Coordinates" }));
    await user.type(screen.getByLabelText("Latitude"), "-6,2");
    await user.type(screen.getByLabelText("Longitude"), "106,8");

    await user.click(
      screen.getByRole("button", { name: "Use these coordinates" }),
    );

    expect(onChange).toHaveBeenCalledWith({
      cityId: null,
      label: "Custom location (-6.2000, 106.8000)",
      latitude: -6.2,
      longitude: 106.8,
      timezone: "Asia/Jakarta",
    });
  });
});

function mockNearest(distanceKm = 2.3) {
  mockIPC((command, payload) => {
    ipcCalls.push({ command, payload });

    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }

    if (command === "search_cities") {
      return { cities: [], total: 0 };
    }

    if (command === "nearest_city") {
      return { city: jakarta, distanceKm };
    }

    return undefined;
  });
}

describe("Device location", () => {
  test("suggests the nearest city and waits for confirmation", async () => {
    mockNearest();

    stubGeolocation((success) =>
      success({
        coords: { latitude: -6.2, longitude: 106.8, accuracy: 30 },
      } as GeolocationPosition),
    );

    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Use my location" }));

    expect(
      await screen.findByText("Nearest city: Jakarta, Indonesia"),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/2 km from the detected point · system accuracy ±30 m/),
    ).toBeInTheDocument();

    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Use this city" }));

    expect(onChange).toHaveBeenCalledWith({
      cityId: jakarta.id,
      label: "Jakarta, Indonesia",
      latitude: jakarta.latitude,
      longitude: jakarta.longitude,
      timezone: jakarta.timezone,
    });
  });

  test("warns when the system location is coarse", async () => {
    mockNearest();

    stubGeolocation((success) =>
      success({
        coords: { latitude: -6.2, longitude: 106.8, accuracy: 50_000 },
      } as GeolocationPosition),
    );

    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Use my location" }));

    expect(
      await screen.findByText(/Your system location looks coarse/),
    ).toBeInTheDocument();

    expect(onChange).not.toHaveBeenCalled();
  });

  test("dismisses the suggestion without changing the location", async () => {
    mockNearest();

    stubGeolocation((success) =>
      success({
        coords: { latitude: -6.2, longitude: 106.8, accuracy: 30 },
      } as GeolocationPosition),
    );

    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Use my location" }));

    await user.click(
      await screen.findByRole("button", { name: "Search instead" }),
    );

    expect(
      screen.queryByText("Nearest city: Jakarta, Indonesia"),
    ).not.toBeInTheDocument();

    expect(onChange).not.toHaveBeenCalled();
  });

  test("explains a denied permission without changing the location", async () => {
    mockTimezones();

    stubGeolocation((_success, error) =>
      error({ code: 1, message: "denied" } as GeolocationPositionError),
    );

    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Use my location" }));

    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Could not use your location",
        type: "error",
        description:
          "Location permission was denied. Search for your city instead.",
      }),
    );

    expect(onChange).not.toHaveBeenCalled();

    expect(
      ipcCalls.some(({ command, payload }) => {
        const log = payload as {
          level?: string;
          message?: string;
          detail?: { code?: string };
        };

        return (
          command === "append_log" &&
          log.level === "warn" &&
          log.message === "Device location lookup failed" &&
          log.detail?.code === "denied"
        );
      }),
    ).toBe(true);
  });

  test("explains when the system has no device location", async () => {
    mockTimezones();

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: undefined,
    });

    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const onChange = vi.fn<(location: LocationSelection) => void>();

    renderWithQuery(<LocationStep value={null} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Use my location" }));

    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Could not use your location",
        description:
          "This system does not provide a device location. Search for your city instead.",
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
  });
});
