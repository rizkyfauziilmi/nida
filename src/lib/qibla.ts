import { invoke } from "@tauri-apps/api/core";

/** Mirrors `qibla::model::QiblaRequest`. */
export type QiblaRequest = {
  latitude: number;
  longitude: number;
};

/** Mirrors `qibla::model::QiblaResponse`. */
export type QiblaResponse = {
  /** Great-circle initial bearing from true north, in `0..360` degrees. */
  bearingDegrees: number;
};

const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

/** Normalize an angle to `0..360`. */
export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/** Approximate 8-wind cardinal label for a bearing. */
export function cardinalDirection(degrees: number): string {
  return CARDINALS[Math.round(normalizeDegrees(degrees) / 45) % 8];
}

export function getQiblaDirection(
  request: QiblaRequest,
): Promise<QiblaResponse> {
  return invoke<QiblaResponse>("get_qibla_direction", { request });
}
