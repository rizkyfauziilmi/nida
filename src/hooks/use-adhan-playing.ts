import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useAdhanPlayingQuery } from "@/hooks/queries/desktop";
import { queryKeys } from "@/lib/query/keys";

/** Poll the backend because playback can start or stop outside the UI. */
export function useAdhanPlaying() {
  const queryClient = useQueryClient();
  const query = useAdhanPlayingQuery();
  const playing = query.data ?? false;

  const setPlaying = useCallback(
    (next: boolean) => {
      queryClient.setQueryData(queryKeys.adhanPlaying, next);
    },
    [queryClient],
  );

  return { playing, setPlaying };
}
