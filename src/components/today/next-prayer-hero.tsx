import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { describeCountdown, formatClock } from "@/lib/domain/datetime";
import { PRAYER_LABELS, type PrayerTime } from "@/lib/ipc/prayer";
import { PrayerProgress } from "./prayer-progress";
import { StatusBadge } from "./status-badge";
import type { TomorrowState } from "./tomorrow-state";

export function NextPrayerHero({
  hero,
  next,
  previous,
  now,
  timezone,
  tomorrow,
  onRetryTomorrow,
}: {
  hero: PrayerTime | undefined;
  next: PrayerTime | undefined;
  previous: PrayerTime | undefined;
  now: number;
  timezone: string;
  tomorrow: TomorrowState;
  onRetryTomorrow: () => void;
}) {
  return (
    <section
      aria-label={next ? "Next prayer" : "Prayer status"}
      className="rounded-xl border border-primary/20 bg-primary/[0.03] p-5"
    >
      {hero ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {next ? "Next prayer" : "Tomorrow"}
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">
                {PRAYER_LABELS[hero.prayer]}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-medium tabular-nums">
                <time dateTime={hero.local}>
                  {formatClock(hero.local, timezone)}
                </time>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                in {describeCountdown(hero.epochMs, now)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {!next && <Badge variant="outline">Tomorrow</Badge>}
            {hero.status !== "actual" && <StatusBadge status={hero.status} />}
          </div>

          <PrayerProgress
            previous={previous}
            next={hero}
            now={now}
            label={PRAYER_LABELS[hero.prayer]}
          />
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-lg font-medium">
            All prayers for today are complete.
          </p>
          {tomorrow.status === "loading" && (
            <p className="text-sm text-muted-foreground">
              Loading tomorrow's Fajr…
            </p>
          )}
          {tomorrow.status === "error" && (
            <div className="text-sm text-muted-foreground">
              <p>Tomorrow's Fajr could not be loaded. {tomorrow.message}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={onRetryTomorrow}
              >
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
