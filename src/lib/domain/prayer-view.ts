import type { Messages } from "@/lib/i18n";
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

export function remindersLabel(
  preferences: NotificationPreferences,
  messages: Messages,
): string {
  if (!preferences.enabled) {
    return messages.today.remindersOff;
  }

  if (!preferences.preReminderEnabled) {
    return messages.today.remindersAtPrayer;
  }

  return messages.today.remindersBefore(preferences.preReminderMinutes);
}
