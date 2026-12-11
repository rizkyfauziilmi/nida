import type { PrayerTimesRequest } from "@/lib/ipc/prayer";
import type { QiblaRequest } from "@/lib/ipc/qibla";

/** Stable cache keys for the Tauri commands the UI reads. */
export const queryKeys = {
  settings: ["settings"] as const,
  launchAtLogin: ["desktop", "launchAtLogin"] as const,
  adhanPlaying: ["desktop", "adhanPlaying"] as const,
  timezones: ["locations", "timezones"] as const,
  cities: (query: string) => ["locations", "cities", query] as const,
  prayerTimes: (request: PrayerTimesRequest) => ["prayer", request] as const,
  qibla: (request: QiblaRequest) => ["qibla", request] as const,
  logs: ["logs"] as const,
};
