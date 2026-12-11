import { PRAYER_LABELS, type PrayerTime } from "@/lib/ipc/prayer";

export function PrayerProgress({
  previous,
  next,
  now,
  label,
}: {
  previous: PrayerTime | undefined;
  next: PrayerTime;
  now: number;
  label: string;
}) {
  if (!previous) {
    return null;
  }

  const total = next.epochMs - previous.epochMs;
  if (total <= 0) {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, (now - previous.epochMs) / total));
  const percent = Math.round(ratio * 100);

  return (
    <div
      role="progressbar"
      aria-label={`Time from ${PRAYER_LABELS[previous.prayer]} to ${label}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary/70 transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
