import { QueryClient } from "@tanstack/react-query";

/**
 * IPC is local and deterministic, so failures are not transient. Retrying adds
 * latency and can repeat a command that already reached Rust.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        staleTime: 30_000,
      },
    },
  });
}

export const queryClient = createQueryClient();
