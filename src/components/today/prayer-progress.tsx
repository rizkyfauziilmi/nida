import { useMessages } from "@/app/language-context";
import type { PrayerTime } from "@/lib/ipc/prayer";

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
  const messages = useMessages();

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
      aria-label={messages.today.progressLabel(
        messages.prayers[previous.prayer],
        label,
      )}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-primary/10"
    >
      <div
        className="h-full rounded-full bg-primary/70 transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
