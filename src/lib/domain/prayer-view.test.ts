import { describe, expect, test } from "vitest";
import { previousPrayer, remindersLabel } from "@/lib/domain/prayer-view";
import { en } from "@/lib/i18n/en";
import type { Prayer, PrayerTime } from "@/lib/ipc/prayer";

function time(prayer: Prayer): PrayerTime {
  return {
    prayer,
    local: "2026-12-09T00:00:00+07:00",
    utc: "2026-12-08T17:00:00Z",
    epochMs: 0,
    status: "actual",
  };
}

describe("previousPrayer", () => {
  test("skips sunrise", () => {
    const times = [time("fajr"), time("sunrise"), time("dhuhr")];
    expect(previousPrayer(times, 2)?.prayer).toBe("fajr");
  });

  test("returns undefined before the first prayer", () => {
    expect(previousPrayer([time("fajr")], 0)).toBeUndefined();
  });
});

describe("remindersLabel", () => {
  test("reports off, prayer-time only, and pre-reminder states", () => {
    expect(
      remindersLabel(
        {
          enabled: false,
          preReminderEnabled: false,
          preReminderMinutes: 10,
          endReminderEnabled: false,
          endReminderMinutes: 10,
        },
        en,
      ),
    ).toBe("Reminders off");

    expect(
      remindersLabel(
        {
          enabled: true,
          preReminderEnabled: false,
          preReminderMinutes: 10,
          endReminderEnabled: false,
          endReminderMinutes: 10,
        },
        en,
      ),
    ).toBe("Reminders on at prayer time");

    expect(
      remindersLabel(
        {
          enabled: true,
          preReminderEnabled: true,
          preReminderMinutes: 10,
          endReminderEnabled: false,
          endReminderMinutes: 10,
        },
        en,
      ),
    ).toBe("Reminders on · 10 min before");
  });
});
