import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { City } from "@/lib/locations";
import { freshDraft, type OnboardingDraft } from "@/lib/onboarding";
import type { AppSettings } from "@/lib/settings";
import { OnboardingFlow } from "./onboarding-flow";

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

function mockCitySearch() {
  mockIPC((command) => {
    if (command === "search_cities") {
      return { cities: [jakarta], total: 1 };
    }

    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }

    return undefined;
  });
}

afterEach(() => {
  cleanup();
  clearMocks();
});

describe("OnboardingFlow", () => {
  test("walks from city search to a saved setup", async () => {
    mockCitySearch();
    const user = userEvent.setup();
    const onSubmit = vi.fn<(settings: AppSettings) => Promise<void>>(
      async () => {},
    );

    render(<OnboardingFlow initial={freshDraft()} onSubmit={onSubmit} />);

    const continueButton = screen.getByRole("button", { name: /continue/i });
    expect(continueButton).toBeDisabled();

    const cityInput = screen.getByRole("combobox", { name: "Search city" });
    await user.click(cityInput);

    const cityOption = await screen.findByRole("option", { name: /Jakarta/ });
    await user.click(cityOption);
    expect(continueButton).toBeEnabled();

    await user.click(continueButton);
    expect(
      screen.getByRole("heading", { name: "How should we calculate?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(
      screen.getByRole("heading", { name: "Review your setup" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Jakarta, Indonesia").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Start Nida" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      location: {
        cityId: jakarta.id,
        label: "Jakarta, Indonesia",
        latitude: jakarta.latitude,
        longitude: jakarta.longitude,
        timezone: jakarta.timezone,
      },
      calculation: expect.objectContaining({
        method: "muslimWorldLeague",
        madhab: "shafi",
        highLatitudeRule: "recommended",
      }),
    });
  });

  test("prefills a reconfigure and can cancel", async () => {
    mockCitySearch();
    const user = userEvent.setup();
    const onSubmit = vi.fn<(settings: AppSettings) => Promise<void>>(
      async () => {},
    );
    const onCancel = vi.fn();
    const initial: OnboardingDraft = {
      location: {
        cityId: jakarta.id,
        label: "Jakarta, Indonesia",
        latitude: jakarta.latitude,
        longitude: jakarta.longitude,
        timezone: jakarta.timezone,
      },
      calculation: freshDraft().calculation,
    };

    render(
      <OnboardingFlow
        initial={initial}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Update your setup" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue/i })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("shows a save error and stays on review", async () => {
    mockCitySearch();
    const user = userEvent.setup();
    const onSubmit = vi.fn<(settings: AppSettings) => Promise<void>>(
      async () => {
        throw { code: "storage", message: "The disk is full." };
      },
    );

    render(
      <OnboardingFlow
        initial={{
          location: {
            cityId: jakarta.id,
            label: "Jakarta, Indonesia",
            latitude: jakarta.latitude,
            longitude: jakarta.longitude,
            timezone: jakarta.timezone,
          },
          calculation: freshDraft().calculation,
        }}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: "Start Nida" }));

    expect(await screen.findByText("The disk is full.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Review your setup" }),
    ).toBeInTheDocument();
  });
});
