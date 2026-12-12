import { RefreshCw } from "lucide-react";
import { useLanguage, useMessages } from "@/app/language-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { describeCountdown, formatClock } from "@/lib/domain/datetime";
import type { PrayerTime } from "@/lib/ipc/prayer";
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
  const messages = useMessages();
  const locale = useLanguage();

  return (
    <section
      aria-label={
        next ? messages.today.nextPrayer : messages.today.prayerStatus
      }
    >
      <Card className="gap-0 border border-primary/15 bg-primary/[0.03] py-5 shadow-none ring-0 dark:bg-primary/[0.06]">
        <CardContent className="px-5">
          {hero ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                    {next ? messages.today.nextPrayer : messages.today.tomorrow}
                  </p>
                  <p className="mt-1.5 text-4xl font-semibold tracking-tight">
                    {messages.prayers[hero.prayer]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-semibold tabular-nums">
                    <time dateTime={hero.local}>
                      {formatClock(hero.local, timezone, locale)}
                    </time>
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {messages.today.inCountdown(
                      describeCountdown(hero.epochMs, now, messages.countdown),
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {!next && (
                  <Badge variant="outline">{messages.today.tomorrow}</Badge>
                )}
                {hero.status !== "actual" && (
                  <StatusBadge status={hero.status} />
                )}
              </div>

              <PrayerProgress
                previous={previous}
                next={hero}
                now={now}
                label={messages.prayers[hero.prayer]}
              />
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-lg font-medium">
                {messages.today.allComplete}
              </p>
              {tomorrow.status === "loading" && (
                <p className="text-sm text-muted-foreground">
                  {messages.today.loadingTomorrow}
                </p>
              )}
              {tomorrow.status === "error" && (
                <div className="text-sm text-muted-foreground">
                  <p>{messages.today.tomorrowFailed(tomorrow.message)}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={onRetryTomorrow}
                  >
                    <RefreshCw aria-hidden="true" />
                    {messages.common.tryAgain}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
