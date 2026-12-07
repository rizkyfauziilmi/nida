import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { City } from "@/lib/locations";
import { CitySearch } from "./city-search";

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
});

test("shows the total number of matches", async () => {
  mockIPC((command) => {
    if (command === "search_cities") {
      return { cities: [jakarta], total: 42 };
    }

    return undefined;
  });

  render(<CitySearch selected={null} onSelect={() => {}} />);

  expect(await screen.findByText("42 matches")).toBeInTheDocument();
});

test("uses location-neutral copy and explains the exclusion", () => {
  mockIPC(() => ({ cities: [], total: 0 }));

  render(<CitySearch selected={null} onSelect={() => {}} />);

  expect(screen.getByText(/capitals/i)).toBeInTheDocument();
  expect(screen.getByText(/stand against occupation/i)).toBeInTheDocument();
});
