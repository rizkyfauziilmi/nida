import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, resetSettings, saveSettings } from "@/lib/ipc/settings";
import { queryKeys } from "@/lib/query/keys";

export function useSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: getSettings,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * Saves settings without touching the cache. BootGate writes the saved value
 * after its first-run side effects so the boot state changes in the old order.
 */
export function useSaveSettings() {
  return useMutation({ mutationFn: saveSettings });
}

export function useResetSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetSettings,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.settings, null);
    },
  });
}
