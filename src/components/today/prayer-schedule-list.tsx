import { useLanguage, useMessages } from "@/app/language-context";
import { Badge } from "@/components/ui/badge";
import { formatClock } from "@/lib/domain/datetime";
import type { PrayerTime } from "@/lib/ipc/prayer";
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
  const messages = useMessages();
  const locale = useLanguage();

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
                {messages.prayers[time.prayer]}
              </span>
              {isSunrise && (
                <span className="text-xs text-muted-foreground">
                  {messages.today.notAPrayer}
                </span>
              )}
              {isNext && (
                <Badge variant="secondary">{messages.today.next}</Badge>
              )}
              {time.status !== "actual" && <StatusBadge status={time.status} />}
            </div>

            <p className="text-sm tabular-nums">
              <time dateTime={time.local}>
                {formatClock(time.local, timezone, locale)}
              </time>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
