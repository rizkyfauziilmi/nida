import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getPrayerTimes, type PrayerTimesRequest } from "@/lib/ipc/prayer";
import { queryKeys } from "@/lib/query/keys";

/** Deterministic calculation, cached until its request inputs change. */
export function usePrayerTimes(request: PrayerTimesRequest) {
  return useQuery({
    queryKey: queryKeys.prayerTimes(request),
    queryFn: () => getPrayerTimes(request),
    staleTime: Number.POSITIVE_INFINITY,
    // Keep the previous schedule visible while a new date or setting loads.
    placeholderData: keepPreviousData,
  });
}

/** Tomorrow's schedule is only needed after the last prayer of the day. */
export function useTomorrowPrayerTimes(
  request: PrayerTimesRequest,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.prayerTimes(request),
    queryFn: () => getPrayerTimes(request),
    staleTime: Number.POSITIVE_INFINITY,
    enabled,
  });
}
