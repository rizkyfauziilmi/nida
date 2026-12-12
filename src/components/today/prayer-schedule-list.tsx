import { useLanguage, useMessages } from "@/app/language-context";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    <Card className="gap-0 py-0">
      <CardHeader className="border-b border-border/60 px-5 pt-4 pb-4!">
        <CardTitle role="heading" aria-level={2}>
          {messages.today.scheduleTitle}
        </CardTitle>
        <CardDescription>{messages.today.scheduleBody}</CardDescription>
      </CardHeader>
      <ul>
        {times.map((time, index) => {
          const isNext = index === nextIndex;
          const isSunrise = time.prayer === "sunrise";
          const isPast = time.epochMs <= now && !isNext;

          return (
            <li
              key={time.prayer}
              aria-current={isNext ? "time" : undefined}
              className={cn(
                "flex items-center justify-between gap-4 border-b border-l-2 border-border/60 border-l-transparent px-5 py-3.5 last:border-b-0",
                isNext && "border-l-primary bg-secondary/50",
                (isPast || isSunrise) && "text-muted-foreground",
              )}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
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
                {time.status !== "actual" && (
                  <StatusBadge status={time.status} />
                )}
              </div>

              <p
                className={cn(
                  "shrink-0 text-sm tabular-nums",
                  isNext && "font-semibold",
                )}
              >
                <time dateTime={time.local}>
                  {formatClock(time.local, timezone, locale)}
                </time>
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
