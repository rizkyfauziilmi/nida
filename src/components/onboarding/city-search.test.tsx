import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { CitySearch } from "@/components/onboarding/city-search";
import { toast } from "@/components/ui/toast";
import { locationFromCity } from "@/lib/domain/onboarding";
import type { City } from "@/lib/ipc/locations";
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

afterEach(() => {
  cleanup();
  clearMocks();
  vi.restoreAllMocks();
});

test("reports a failed search by toast", async () => {
  mockIPC((command) => {
    if (command === "search_cities") {
      throw new Error("City index unavailable.");
    }
  });
  const addToast = vi.spyOn(toast, "add");

  renderWithQuery(<CitySearch selected={null} onSelect={() => {}} />);

  await waitFor(() => {
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "City search failed",
        type: "error",
        description: expect.stringContaining("City index unavailable."),
      }),
    );
  });
});

test("shows the total number of matches", async () => {
  mockIPC((command) => {
    if (command === "search_cities") {
      return { cities: [jakarta], total: 42 };
    }

    return undefined;
  });

  renderWithQuery(<CitySearch selected={null} onSelect={() => {}} />);

  expect(await screen.findByText("42 matches")).toBeInTheDocument();
});

test("shows the selected city on mount and when a selection arrives later", () => {
  mockIPC(() => ({ cities: [jakarta], total: 1 }));

  const selected = locationFromCity(jakarta);
  const { rerender } = renderWithQuery(
    <CitySearch selected={selected} onSelect={() => {}} />,
  );
  const input = screen.getByRole("combobox", { name: "Search city" });

  expect(input).toHaveValue(selected.label);

  rerender(<CitySearch selected={null} onSelect={() => {}} />);
  rerender(<CitySearch selected={selected} onSelect={() => {}} />);

  expect(input).toHaveValue(selected.label);
});

test("uses location-neutral copy and explains the exclusion", () => {
  mockIPC(() => ({ cities: [], total: 0 }));

  renderWithQuery(<CitySearch selected={null} onSelect={() => {}} />);

  expect(screen.getByText(/capitals/i)).toBeInTheDocument();
  expect(screen.getByText(/stand against occupation/i)).toBeInTheDocument();
});

test("selects a city from the combobox and calls onSelect", async () => {
  const onSelect = vi.fn();
  mockIPC(() => ({ cities: [jakarta], total: 1 }));

  const user = userEvent.setup();
  renderWithQuery(<CitySearch selected={null} onSelect={onSelect} />);

  const input = screen.getByRole("combobox", { name: "Search city" });
  await user.click(input);

  await user.type(input, "Jakarta");

  const item = await screen.findByRole("option", { name: /Jakarta/ });
  await user.click(item);

  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith(locationFromCity(jakarta));
});
