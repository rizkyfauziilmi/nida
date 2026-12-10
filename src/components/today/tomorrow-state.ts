import type { PrayerTimesResponse } from "@/lib/ipc/prayer";

export type TomorrowState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; data: PrayerTimesResponse }
  | { status: "error"; message: string };
