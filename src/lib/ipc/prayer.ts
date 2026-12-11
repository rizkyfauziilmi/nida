import { invoke } from "@tauri-apps/api/core";

/** Mirrors `prayer::config::PrayerTimesRequest`. */
export type PrayerTimesRequest = {
  date: string;
  latitude: number;
  longitude: number;
  timezone: string;
  method?: CalculationMethod;
  madhab?: Madhab;
  highLatitudeRule?: HighLatitudeRule;
  polarEstimation?: PolarEstimation;
  rounding?: Rounding;
  adjustmentsMinutes?: Adjustments;
  customAngles?: CustomAngles;
};

export type CalculationMethod =
  | "muslimWorldLeague"
  | "egyptian"
  | "karachi"
  | "ummAlQura"
  | "dubai"
  | "moonsightingCommittee"
  | "northAmerica"
  | "kuwait"
  | "qatar"
  | "singapore"
  | "tehran"
  | "turkey"
  | "france"
  | "algeria"
  | "kemenag"
  | "other";

export type Madhab = "shafi" | "hanafi";

export type HighLatitudeRule =
  | "middleOfTheNight"
  | "seventhOfTheNight"
  | "twilightAngle"
  | "localRelativeEstimation"
  | "recommended";

export type PolarEstimation = "nearestLatitude" | "reference45";

export type Rounding = "nearest" | "up" | "none";

export type Adjustments = {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
};

export type CustomAngles = {
  fajr: number;
  isha: number;
};

export type Prayer = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export type TimeStatus = "actual" | "estimated" | "alternative";

export type PrayerTime = {
  prayer: Prayer;
  /** RFC 3339 timestamp in the requested timezone. */
  local: string;
  /** RFC 3339 timestamp in UTC. */
  utc: string;
  epochMs: number;
  status: TimeStatus;
};

export type PrayerTimesResponse = {
  date: string;
  timezone: string;
  method: CalculationMethod;
  madhab: Madhab;
  times: PrayerTime[];
  notes: Note[];
  referenceLatitude?: number;
};

/** Why the engine substituted a reference latitude. */
export type ReferenceLatitudeReason =
  | "polarEstimation"
  | "nearestLatitude"
  | "moonsightingSummerAnchor"
  | "other";

/** A structured calculation note, translated by the interface. */
export type Note =
  | { code: "estimated" }
  | {
      code: "referenceLatitude";
      referenceLatitude: number;
      requestedLatitude: number;
      reason: ReferenceLatitudeReason;
    };

export type PrayerErrorCode =
  | "invalid_coordinates"
  | "invalid_date"
  | "invalid_timezone"
  | "invalid_adjustment"
  | "invalid_custom_angles"
  | "unexpected_custom_angles"
  | "invalid_high_latitude_rule"
  | "polar_unresolved"
  | "asr_unreachable"
  | "calculation_failed";

export type PrayerError = {
  code: PrayerErrorCode;
  message: string;
};

export function getPrayerTimes(
  request: PrayerTimesRequest,
): Promise<PrayerTimesResponse> {
  return invoke<PrayerTimesResponse>("get_prayer_times", { request });
}
