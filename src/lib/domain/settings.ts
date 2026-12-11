import type { AppSettings } from "@/lib/ipc/settings";

const SAVED_TITLES: Record<keyof AppSettings, string> = {
  location: "Location saved",
  calculation: "Prayer times saved",
  notifications: "Reminders saved",
  adhan: "Adhan saved",
  desktop: "App settings saved",
};

/** Name the saved settings, or fall back when several groups changed at once. */
export function savedSettingsTitle(
  before: AppSettings,
  after: AppSettings,
): string {
  const changed = (Object.keys(SAVED_TITLES) as (keyof AppSettings)[]).filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );

  return changed.length === 1 ? SAVED_TITLES[changed[0]] : "Settings saved";
}
