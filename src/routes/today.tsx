import { useEffect } from "react";
import { useSettings } from "@/app/settings-context";
import { PrayerTimesError } from "@/components/today/prayer-times-error";
import {
  TodayContent,
  TodaySkeleton,
  type TomorrowState,
} from "@/components/today/today-content";
import { TodayHeader } from "@/components/today/today-header";
import { useStopAdhan } from "@/hooks/queries/desktop";
import { usePrayerTimes, useTomorrowPrayerTimes } from "@/hooks/queries/prayer";
import { useAdhanPlaying } from "@/hooks/use-adhan-playing";
import { useNow } from "@/hooks/use-now";
import { addDays, todayInTimeZone } from "@/lib/domain/datetime";
import { prayerTimesRequest } from "@/lib/domain/prayer-request";
import { previousPrayer } from "@/lib/domain/prayer-view";
import { describeError } from "@/lib/errors";
import { notifyError } from "@/lib/notify";

export function TodayRoute() {
  const { settings } = useSettings();
  const now = useNow(30_000);
  const date = todayInTimeZone(settings.location.timezone, new Date(now));
  const query = usePrayerTimes(prayerTimesRequest(settings, date));
  const { playing } = useAdhanPlaying();
  const stopAdhan = useStopAdhan();

  const today = query.data;
  const lastPrayer = today
    ? previousPrayer(today.times, today.times.length)
    : undefined;
  const dayComplete = lastPrayer !== undefined && lastPrayer.epochMs <= now;

  const tomorrowQuery = useTomorrowPrayerTimes(
    prayerTimesRequest(settings, addDays(date, 1)),
    dayComplete,
  );

  const { isRefetchError, error, refetch } = query;

  useEffect(() => {
    if (!isRefetchError) {
      return;
    }

    notifyError("Could not refresh prayer times", {
      description: describeError(error),
      action: { label: "Try again", onClick: () => void refetch() },
    });
  }, [isRefetchError, error, refetch]);

  let tomorrow: TomorrowState = { status: "idle" };

  if (dayComplete) {
    if (tomorrowQuery.isPending) {
      tomorrow = { status: "loading" };
    } else if (tomorrowQuery.isError) {
      tomorrow = {
        status: "error",
        message: describeError(tomorrowQuery.error),
      };
    } else if (tomorrowQuery.data) {
      tomorrow = { status: "ready", data: tomorrowQuery.data };
    }
  }

  const handleStopAdhan = async () => {
    try {
      await stopAdhan.mutateAsync();
    } catch (error) {
      notifyError("Could not stop the Adhan", {
        description: describeError(error),
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <TodayHeader
        date={date}
        locationLabel={settings.location.label}
        timezone={settings.location.timezone}
      />

      {query.isPending && <TodaySkeleton />}

      {query.isError && !today && (
        <PrayerTimesError
          message={describeError(query.error)}
          onRetry={() => void refetch()}
        />
      )}

      {today && (
        <TodayContent
          data={today}
          settings={settings}
          now={now}
          tomorrow={tomorrow}
          onRetryTomorrow={() => void tomorrowQuery.refetch()}
          adhanPlaying={playing}
          onStopAdhan={handleStopAdhan}
        />
      )}
    </div>
  );
}
