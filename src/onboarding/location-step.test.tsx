import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { LocationSelection } from "@/lib/settings";
import { LocationStep } from "./location-step";

function mockTimezones() {
  mockIPC((command) => {
    if (command === "list_timezones") {
      return ["Asia/Jakarta", "UTC"];
    }
    if (command === "search_cities") {
      return { cities: [], total: 0 };
    }
    return undefined;
  });
}

afterEach(() => {
  cleanup();
  clearMocks();
});

describe("Manual location form", () => {
  test("shows field errors and blocks invalid submit", async () => {
    mockTimezones();
    const user = userEvent.setup();
    const onChange = vi.fn<(location: LocationSelection) => void>();

    render(<LocationStep value={null} onChange={onChange} />);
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

    render(<LocationStep value={null} onChange={onChange} />);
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
