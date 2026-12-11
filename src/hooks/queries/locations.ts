import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { listTimezones, nearestCity, searchCities } from "@/lib/ipc/locations";
import { queryKeys } from "@/lib/query/keys";

export function useCitySearch(query: string) {
  return useQuery({
    queryKey: queryKeys.cities(query),
    queryFn: () => searchCities(query),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useTimezones() {
  return useQuery({
    queryKey: queryKeys.timezones,
    queryFn: listTimezones,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useNearestCity() {
  return useMutation({
    mutationFn: ({
      latitude,
      longitude,
    }: {
      latitude: number;
      longitude: number;
    }) => nearestCity(latitude, longitude),
  });
}
