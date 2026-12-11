/** Civil-date and countdown helpers that never depend on the host timezone. */

/** The civil date in `timeZone` as `YYYY-MM-DD`. */
export function todayInTimeZone(timeZone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")}`;
}

/** Format an RFC 3339 instant as a clock time in `timeZone` for `locale`. */
export function formatClock(
  iso: string,
  timeZone: string,
  locale: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** Add whole days to a `YYYY-MM-DD` civil date without using the host timezone. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));

  return next.toISOString().slice(0, 10);
}

/** Format a `YYYY-MM-DD` civil date as "Friday, 4 December 2026". */
export function formatDateLabel(date: string, locale: string): string {
  const [year, month, day] = date.split("-").map(Number);

  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Index of the first prayer still ahead of `nowMs`, or `-1`. Sunrise is not a prayer. */
export function nextPrayerIndex(
  times: readonly { epochMs: number; prayer?: string }[],
  nowMs: number,
): number {
  return times.findIndex(
    (time) => time.prayer !== "sunrise" && time.epochMs > nowMs,
  );
}

/** Localized wording for a countdown. Keep the math in this module. */
export type CountdownLabels = {
  now: string;
  lessThanMinute: string;
  hours: (hours: number) => string;
  minutes: (minutes: number) => string;
  hoursMinutes: (hours: number, minutes: number) => string;
};

/** A calm, coarse countdown: "2h 14m", "9m", or "less than a minute". */
export function describeCountdown(
  targetMs: number,
  nowMs: number,
  labels: CountdownLabels,
): string {
  const remaining = Math.max(0, targetMs - nowMs);

  if (remaining === 0) {
    return labels.now;
  }

  if (remaining < 60_000) {
    return labels.lessThanMinute;
  }

  const totalMinutes = Math.ceil(remaining / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return labels.hoursMinutes(hours, minutes);
  }

  if (hours > 0) {
    return labels.hours(hours);
  }

  return labels.minutes(minutes);
}
