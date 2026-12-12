import { BellRing, Square } from "lucide-react";
import { Link } from "react-router";
import { useMessages } from "@/app/language-context";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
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
  const messages = useMessages();

  return (
    <Item variant="outline" className="bg-card">
      <ItemMedia variant="icon" className="text-muted-foreground">
        <BellRing aria-hidden="true" />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="line-clamp-none w-full">
          {remindersLabel(settings.notifications, messages)}
        </ItemTitle>
        <ItemDescription>
          {settings.adhan.enabled
            ? messages.today.adhanOn
            : messages.today.adhanOff}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        {adhanPlaying ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStopAdhan}
          >
            <Square aria-hidden="true" />
            {messages.today.stopAdhan}
          </Button>
        ) : (
          <Link
            to="/settings?section=reminders"
            className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {messages.common.change}
          </Link>
        )}
      </ItemActions>
    </Item>
  );
}
