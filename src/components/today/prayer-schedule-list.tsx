import { Badge } from "@/components/ui/badge";
import { formatClock } from "@/lib/domain/datetime";
import { PRAYER_LABELS, type PrayerTime } from "@/lib/ipc/prayer";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export function PrayerScheduleList({
  times,
  timezone,
  now,
  nextIndex,
}: {
  times: PrayerTime[];
  timezone: string;
  now: number;
  nextIndex: number;
}) {
  return (
    <ul className="overflow-hidden rounded-xl border border-border/70 bg-card">
      {times.map((time, index) => {
        const isNext = index === nextIndex;
        const isSunrise = time.prayer === "sunrise";
        const isPast = time.epochMs <= now && !isNext;

        return (
          <li
            key={time.prayer}
            aria-current={isNext ? "time" : undefined}
            className={cn(
              "flex items-center justify-between gap-4 border-b border-l-2 border-border/60 border-l-transparent px-4 py-3 last:border-b-0",
              isNext && "border-l-primary bg-secondary/40",
              isPast && !isSunrise && "text-muted-foreground",
              isSunrise && "text-muted-foreground",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "text-sm",
                  isNext ? "font-semibold" : "font-medium",
                )}
              >
                {PRAYER_LABELS[time.prayer]}
              </span>
              {isSunrise && (
                <span className="text-xs text-muted-foreground">
                  Not a prayer
                </span>
              )}
              {isNext && <Badge variant="secondary">Next</Badge>}
              {time.status !== "actual" && <StatusBadge status={time.status} />}
            </div>

            <p className="text-sm tabular-nums">
              <time dateTime={time.local}>
                {formatClock(time.local, timezone)}
              </time>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
