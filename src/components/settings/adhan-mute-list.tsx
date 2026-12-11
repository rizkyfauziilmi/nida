import { useMessages } from "@/app/language-context";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { AdhanPrayer, AdhanPreferences } from "@/lib/ipc/settings";

const ADHAN_PRAYERS: AdhanPrayer[] = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export function AdhanMuteList({
  adhan,
  onChange,
}: {
  adhan: AdhanPreferences;
  onChange: (update: Partial<AdhanPreferences>) => void;
}) {
  const messages = useMessages();

  return (
    <div className="px-5 py-4">
      <p className="mb-1 text-sm font-medium">
        {messages.settings.adhan.muteTitle}
      </p>
      <p className="mb-3 text-xs text-muted-foreground">
        {messages.settings.adhan.muteBody}
      </p>
      <ItemGroup className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/70">
        {ADHAN_PRAYERS.map((id) => {
          const muted = adhan.mutedPrayers.includes(id);

          return (
            <Item key={id} size="sm" role="listitem">
              <ItemContent>
                <ItemTitle id={`adhan-mute-${id}`}>
                  {messages.prayers[id]}
                </ItemTitle>
              </ItemContent>
              <ItemActions>
                <Switch
                  id={`adhan-mute-${id}-switch`}
                  checked={muted}
                  disabled={!adhan.enabled}
                  onCheckedChange={(nextMuted) =>
                    onChange({
                      mutedPrayers: nextMuted
                        ? [...adhan.mutedPrayers, id]
                        : adhan.mutedPrayers.filter((prayer) => prayer !== id),
                    })
                  }
                  aria-labelledby={`adhan-mute-${id}`}
                />
              </ItemActions>
            </Item>
          );
        })}
      </ItemGroup>
    </div>
  );
}
