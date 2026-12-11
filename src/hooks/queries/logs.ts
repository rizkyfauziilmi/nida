import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearLogs,
  type IssueKind,
  listLogs,
  openIssueReport,
} from "@/lib/ipc/logs";
import { queryKeys } from "@/lib/query/keys";

export function useLogs() {
  return useQuery({
    queryKey: queryKeys.logs,
    queryFn: listLogs,
    staleTime: 0,
  });
}

export function useClearLogs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearLogs,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.logs, []);
    },
  });
}

export function useOpenIssueReport() {
  return useMutation({
    mutationFn: ({
      kind,
      includeLogs = false,
    }: {
      kind: IssueKind;
      includeLogs?: boolean;
    }) => openIssueReport(kind, includeLogs),
  });
}
