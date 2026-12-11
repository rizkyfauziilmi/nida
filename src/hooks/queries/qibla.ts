import { useQuery } from "@tanstack/react-query";
import { getQiblaDirection, type QiblaRequest } from "@/lib/ipc/qibla";
import { queryKeys } from "@/lib/query/keys";

export function useQiblaDirection(request: QiblaRequest) {
  return useQuery({
    queryKey: queryKeys.qibla(request),
    queryFn: () => getQiblaDirection(request),
    staleTime: Number.POSITIVE_INFINITY,
  });
}
