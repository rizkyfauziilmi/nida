import { AlertTriangle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "blocked"; message: string }
  | { status: "error"; message: string };

export function SaveStatus({
  state,
  onRetry,
}: {
  state: SaveState;
  onRetry: () => void;
}) {
  if (state.status === "idle") {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-6 flex-wrap items-center gap-2 text-xs text-muted-foreground"
    >
      {state.status === "saving" && (
        <>
          <Spinner className="size-3.5" />
          <span>Saving…</span>
        </>
      )}
      {state.status === "saved" && (
        <>
          <Check className="size-3.5" aria-hidden="true" />
          <span>Saved</span>
        </>
      )}
      {state.status === "blocked" && (
        <>
          <AlertTriangle
            className="size-3.5 text-destructive"
            aria-hidden="true"
          />
          <span className="text-destructive">{state.message}</span>
        </>
      )}
      {state.status === "error" && (
        <>
          <AlertTriangle
            className="size-3.5 text-destructive"
            aria-hidden="true"
          />
          <span className="text-destructive">
            Could not save. {state.message}
          </span>
          <Button type="button" variant="link" size="xs" onClick={onRetry}>
            Try again
          </Button>
        </>
      )}
    </div>
  );
}
