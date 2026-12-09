import type { PrayerTimesRequest } from "@/lib/ipc/prayer";
import type { AppSettings } from "@/lib/ipc/settings";

/** Build the engine request for a saved location and civil date. */
export function prayerTimesRequest(
  settings: AppSettings,
  date: string,
): PrayerTimesRequest {
  const { location, calculation } = settings;

  return {
    date,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    method: calculation.method,
    madhab: calculation.madhab,
    highLatitudeRule: calculation.highLatitudeRule,
    polarEstimation: calculation.polarEstimation,
    ...(calculation.rounding ? { rounding: calculation.rounding } : {}),
    adjustmentsMinutes: calculation.adjustmentsMinutes,
    ...(calculation.customAngles
      ? { customAngles: calculation.customAngles }
      : {}),
  };
}
