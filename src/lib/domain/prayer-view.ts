import type { PrayerTime } from "@/lib/ipc/prayer";
import type { NotificationPreferences } from "@/lib/ipc/settings";

/** The nearest non-sunrise prayer strictly before `index`. */
export function previousPrayer(
  times: readonly PrayerTime[],
  index: number,
): PrayerTime | undefined {
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    if (times[cursor].prayer !== "sunrise") {
      return times[cursor];
    }
  }

  return undefined;
}

export function remindersLabel(preferences: NotificationPreferences): string {
  if (!preferences.enabled) {
    return "Reminders off";
  }

  if (!preferences.preReminderEnabled) {
    return "Reminders on at prayer time";
  }

  return `Reminders on · ${preferences.preReminderMinutes} min before`;
}
