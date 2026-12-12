import { useMessages } from "@/app/language-context";
import { QiblaCard } from "@/components/qibla-card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { nextPrayerIndex } from "@/lib/domain/datetime";
import { previousPrayer } from "@/lib/domain/prayer-view";
import type { PrayerTimesResponse } from "@/lib/ipc/prayer";
import type { AppSettings } from "@/lib/ipc/settings";
import { CalculationMeta } from "./calculation-meta";
import { CalculationNote } from "./calculation-note";
import { NextPrayerHero } from "./next-prayer-hero";
import { PrayerScheduleList } from "./prayer-schedule-list";
import { ReminderStatus } from "./reminder-status";
import type { TomorrowState } from "./tomorrow-state";

export { TodaySkeleton } from "./today-skeleton";
export type { TomorrowState } from "./tomorrow-state";

export function TodayContent({
  data,
  settings,
  now,
  tomorrow,
  onRetryTomorrow,
  adhanPlaying,
  onStopAdhan,
}: {
  data: PrayerTimesResponse;
  settings: AppSettings;
  now: number;
  tomorrow: TomorrowState;
  onRetryTomorrow: () => void;
  adhanPlaying: boolean;
  onStopAdhan: () => void;
}) {
  const messages = useMessages();
  const nextIndex = nextPrayerIndex(data.times, now);
  const next = nextIndex >= 0 ? data.times[nextIndex] : undefined;
  const tomorrowFajr =
    tomorrow.status === "ready"
      ? tomorrow.data.times.find((time) => time.prayer === "fajr")
      : undefined;
  const hero = next ?? tomorrowFajr;
  const previous = next
    ? previousPrayer(data.times, nextIndex)
    : previousPrayer(data.times, data.times.length);

  if (data.times.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{messages.today.noTimesTitle}</EmptyTitle>
          <EmptyDescription>{messages.today.noTimesBody}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <NextPrayerHero
            hero={hero}
            next={next}
            previous={previous}
            now={now}
            timezone={data.timezone}
            tomorrow={tomorrow}
            onRetryTomorrow={onRetryTomorrow}
          />

          <PrayerScheduleList
            times={data.times}
            timezone={data.timezone}
            now={now}
            nextIndex={nextIndex}
          />
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <QiblaCard />

          <ReminderStatus
            settings={settings}
            adhanPlaying={adhanPlaying}
            onStopAdhan={onStopAdhan}
          />

          <CalculationMeta calculation={settings.calculation} />
        </aside>
      </div>

      <CalculationNote notes={data.notes} />
    </div>
  );
}
