import { useEffect } from "react";
import { describeError } from "@/lib/errors";
import { notifyError } from "@/lib/notify";

/** Report a query error once per failed fetch, preserving the old toast copy. */
export function useQueryErrorToast(error: unknown, title: string) {
  useEffect(() => {
    if (error === null || error === undefined) {
      return;
    }

    notifyError(title, { description: describeError(error) });
  }, [error, title]);
}
