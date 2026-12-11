import { Square } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { remindersLabel } from "@/lib/domain/prayer-view";
import type { AppSettings } from "@/lib/ipc/settings";

export function ReminderStatus({
  settings,
  adhanPlaying,
  onStopAdhan,
}: {
  settings: AppSettings;
  adhanPlaying: boolean;
  onStopAdhan: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm">
      <p className="text-muted-foreground">
        <span>{remindersLabel(settings.notifications)}</span>
        {" · "}
        <span>{settings.adhan.enabled ? "Adhan on" : "Adhan off"}</span>
      </p>
      {adhanPlaying ? (
        <Button type="button" variant="outline" size="sm" onClick={onStopAdhan}>
          <Square aria-hidden="true" />
          Stop Adhan
        </Button>
      ) : (
        <Link
          to="/settings?section=reminders"
          className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Change
        </Link>
      )}
    </div>
  );
}
