import { describe, expect, test } from "vitest";
import { cardinalDirection, normalizeDegrees } from "@/lib/ipc/qibla";

describe("qibla helpers", () => {
  test("normalizes negative and wrapped bearings", () => {
    expect(normalizeDegrees(295.154)).toBeCloseTo(295.154);
    expect(normalizeDegrees(-65)).toBeCloseTo(295);
    expect(normalizeDegrees(360)).toBe(0);
    expect(normalizeDegrees(-360)).toBe(0);
  });

  test("maps bearings to the nearest 8-wind cardinal", () => {
    expect(cardinalDirection(0)).toBe("n");
    expect(cardinalDirection(22.4)).toBe("n");
    expect(cardinalDirection(22.5)).toBe("ne");
    expect(cardinalDirection(295.154)).toBe("nw");
    expect(cardinalDirection(359)).toBe("n");
  });
});
