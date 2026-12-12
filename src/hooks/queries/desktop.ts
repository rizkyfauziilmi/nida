import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearAdhanSound,
  getAdhanPlaying,
  getLaunchAtLogin,
  pickAdhanSound,
  previewAdhan,
  setLaunchAtLogin,
  stopAdhan,
} from "@/lib/ipc/desktop";
import { queryKeys } from "@/lib/query/keys";

export function useLaunchAtLogin() {
  return useQuery({
    queryKey: queryKeys.launchAtLogin,
    queryFn: getLaunchAtLogin,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useSetLaunchAtLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setLaunchAtLogin,
    onSuccess: (enabled) => {
      queryClient.setQueryData(queryKeys.launchAtLogin, enabled);
    },
  });
}

/** Playback can start or stop outside the UI, so poll the backend. */
export function useAdhanPlayingQuery() {
  return useQuery({
    queryKey: queryKeys.adhanPlaying,
    queryFn: getAdhanPlaying,
    staleTime: 0,
    refetchInterval: 1000,
    refetchIntervalInBackground: true,
  });
}

export function usePreviewAdhan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      volume,
      sound,
      fadeIn,
    }: {
      volume: number;
      sound: string | null;
      fadeIn: boolean;
    }) => previewAdhan(volume, sound, fadeIn),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.adhanPlaying, true);
    },
  });
}

export function usePickAdhanSound() {
  return useMutation({ mutationFn: pickAdhanSound });
}

export function useClearAdhanSound() {
  return useMutation({ mutationFn: clearAdhanSound });
}

export function useStopAdhan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: stopAdhan,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.adhanPlaying, false);
    },
  });
}
