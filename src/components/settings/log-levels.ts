export const LOG_LEVELS = ["all", "error", "warn", "info", "debug"] as const;

export type LevelFilter = (typeof LOG_LEVELS)[number];

export function isLevelFilter(value: string | null): value is LevelFilter {
  return value !== null && LOG_LEVELS.some((level) => level === value);
}
