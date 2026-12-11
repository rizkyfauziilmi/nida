import { describe, expect, test } from "vitest";
import {
  describeCountdown,
  formatClock,
  formatDateLabel,
  nextPrayerIndex,
  todayInTimeZone,
} from "@/lib/domain/datetime";
import { en } from "@/lib/i18n/en";

describe("todayInTimeZone", () => {
  test("uses the civil date in the requested timezone", () => {
    const instant = new Date("2026-12-04T17:30:00Z");

    expect(todayInTimeZone("Asia/Jakarta", instant)).toBe("2026-12-05");
    expect(todayInTimeZone("America/New_York", instant)).toBe("2026-12-04");
  });

  test("handles a far-east timezone near midnight UTC", () => {
    const instant = new Date("2026-12-04T12:00:00Z");

    expect(todayInTimeZone("Pacific/Kiritimati", instant)).toBe("2026-12-05");
  });
});

describe("formatClock", () => {
  test("formats an instant in the location timezone", () => {
    const iso = "2026-12-04T04:52:00+07:00";

    expect(formatClock(iso, "Asia/Jakarta", "en-GB")).toBe("04:52");
    expect(formatClock(iso, "UTC", "en-GB")).toBe("21:52");
  });

  test("follows the locale's clock format", () => {
    const iso = "2026-12-04T04:52:00+07:00";

    expect(formatClock(iso, "Asia/Jakarta", "id")).toBe("04.52");
  });
});

describe("formatDateLabel", () => {
  test("formats the civil date without shifting it", () => {
    expect(formatDateLabel("2026-12-06", "en-GB")).toBe(
      "Sunday, 6 December 2026",
    );
    expect(formatDateLabel("2026-12-06", "id")).toBe("Minggu, 6 Desember 2026");
  });
});

describe("nextPrayerIndex", () => {
  const times = [{ epochMs: 100 }, { epochMs: 200 }, { epochMs: 300 }];

  test("finds the first prayer ahead", () => {
    expect(nextPrayerIndex(times, 150)).toBe(1);
    expect(nextPrayerIndex(times, 0)).toBe(0);
  });

  test("returns -1 when the day is complete", () => {
    expect(nextPrayerIndex(times, 300)).toBe(-1);
  });

  test("skips sunrise when looking for the next prayer", () => {
    const withSunrise = [
      { epochMs: 100, prayer: "fajr" },
      { epochMs: 200, prayer: "sunrise" },
      { epochMs: 300, prayer: "dhuhr" },
    ];

    expect(nextPrayerIndex(withSunrise, 150)).toBe(2);
  });
});

describe("describeCountdown", () => {
  const now = 1_000_000;

  test("describes the remaining time", () => {
    expect(describeCountdown(now, now, en.countdown)).toBe("now");
    expect(describeCountdown(now + 30_000, now, en.countdown)).toBe(
      "less than a minute",
    );
    expect(describeCountdown(now + 9 * 60_000, now, en.countdown)).toBe("9m");
    expect(
      describeCountdown(now + (2 * 60 + 14) * 60_000, now, en.countdown),
    ).toBe("2h 14m");
    expect(describeCountdown(now + 2 * 60 * 60_000, now, en.countdown)).toBe(
      "2h",
    );
  });
});
