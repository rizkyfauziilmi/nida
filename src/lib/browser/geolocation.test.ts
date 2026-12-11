import { afterEach, describe, expect, test, vi } from "vitest";
import { deviceCoordinates } from "@/lib/browser/geolocation";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("deviceCoordinates", () => {
  test("rejects when the geolocation callback never fires", async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: vi.fn() },
    });

    const result = expect(deviceCoordinates(250)).rejects.toMatchObject({
      code: "timeout",
    });

    await vi.advanceTimersByTimeAsync(250);
    await result;
  });
});
