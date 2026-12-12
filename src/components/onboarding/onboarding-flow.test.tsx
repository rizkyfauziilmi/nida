import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { toast } from "@/components/ui/toast";
import { freshDraft } from "@/lib/domain/onboarding";
import type { City } from "@/lib/ipc/locations";
import type { AppSettings } from "@/lib/ipc/settings";
import { renderWithQuery } from "@/test/render";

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
  vi.restoreAllMocks();
});

describe("OnboardingFlow", () => {
  test("walks from city search to a saved setup", async () => {
    mockCitySearch();
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const closeToast = vi.spyOn(toast, "close");
    const onSubmit = vi.fn<(settings: AppSettings) => Promise<void>>(
      async () => {},
    );
    const onEnableAdhan = vi.fn(async () => {});

    renderWithQuery(
      <OnboardingFlow
        initial={freshDraft()}
        onSubmit={onSubmit}
        onEnableAdhan={onEnableAdhan}
      />,
    );

    const continueButton = screen.getByRole("button", { name: /continue/i });
    expect(continueButton).toBeEnabled();
    await user.click(continueButton);
    expect(
      screen.getByRole("heading", { name: "Where do you pray?" }),
    ).toBeInTheDocument();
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

    const lastToastCall = addToast.mock.calls[addToast.mock.calls.length - 1];
    expect(lastToastCall?.[0]).toEqual(
      expect.objectContaining({
        title: "Turn on Adhan audio?",
        description: "You can change this anytime in Settings.",
        type: "info",
        actionProps: expect.objectContaining({
          children: "Turn on Adhan",
          onClick: expect.any(Function),
        }),
      }),
    );
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      language: "en",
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
    });

    const action = lastToastCall?.[0].actionProps?.onClick;
    expect(action).toBeTypeOf("function");
    action?.({} as never);
    expect(closeToast).toHaveBeenCalledWith("onboarding-feedback");
    expect(onEnableAdhan).toHaveBeenCalledTimes(1);
  });

  test("uses the complete calculation controls and requires custom angles", async () => {
    mockCitySearch();
    const user = userEvent.setup();

    renderWithQuery(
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
          language: freshDraft().language,
          theme: freshDraft().theme,
        }}
        onSubmit={vi.fn(async () => {})}
      />,
    );

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(
      screen.getByRole("combobox", { name: "Polar day/night estimation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nida's default and a common choice worldwide."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The standard Asr calculation, used by most schools."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/move a prayer time earlier or later/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("combobox", { name: "Calculation method" }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Custom angles" }),
    );
    const continueButton = screen.getByRole("button", { name: /continue/i });
    expect(continueButton).toBeDisabled();

    await user.type(
      screen.getByRole("spinbutton", { name: "Fajr angle" }),
      "20",
    );
    expect(continueButton).toBeDisabled();
    await user.type(
      screen.getByRole("spinbutton", { name: "Isha angle" }),
      "18",
    );
    expect(continueButton).toBeEnabled();
  });

  test("starts with the first-run onboarding flow", () => {
    mockCitySearch();

    renderWithQuery(
      <OnboardingFlow
        initial={freshDraft()}
        onSubmit={vi.fn(async () => {})}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Welcome to Nida" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel" }),
    ).not.toBeInTheDocument();
  });

  test("shows a save error and stays on review", async () => {
    mockCitySearch();
    const user = userEvent.setup();
    const addToast = vi.spyOn(toast, "add");
    const onSubmit = vi.fn<(settings: AppSettings) => Promise<void>>(
      async () => {
        throw { code: "storage", message: "The disk is full." };
      },
    );

    renderWithQuery(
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
          language: freshDraft().language,
          theme: freshDraft().theme,
        }}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: "Start Nida" }));

    expect(addToast).toHaveBeenLastCalledWith(
      expect.objectContaining({
        title: "Setup could not be saved",
        description: "The disk is full.",
        type: "error",
      }),
    );
    expect(
      screen.getByRole("heading", { name: "Review your setup" }),
    ).toBeInTheDocument();
  });
});
