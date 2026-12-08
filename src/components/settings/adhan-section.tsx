import { AlertTriangle, Play, Square } from "lucide-react";
import { useState } from "react";
import {
  SettingRow,
  SettingsSection,
} from "@/components/settings/settings-section";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { previewAdhan, stopAdhan } from "@/lib/desktop";
import { describeError } from "@/lib/errors";
import type { AdhanPrayer, AdhanPreferences } from "@/lib/settings";
import { useAdhanPlaying } from "@/lib/use-adhan-playing";

const ADHAN_PRAYERS: { id: AdhanPrayer; label: string }[] = [
  { id: "fajr", label: "Fajr" },
  { id: "dhuhr", label: "Dhuhr" },
  { id: "asr", label: "Asr" },
  { id: "maghrib", label: "Maghrib" },
  { id: "isha", label: "Isha" },
];

export function AdhanSection({
  adhan,
  onChange,
}: {
  adhan: AdhanPreferences;
  onChange: (update: Partial<AdhanPreferences>) => void;
}) {
  const { playing, setPlaying } = useAdhanPlaying();
  const [audioError, setAudioError] = useState<string | null>(null);

  const handlePreview = async () => {
    setAudioError(null);

    try {
      await previewAdhan(adhan.volume);
      setPlaying(true);
    } catch (error) {
      setAudioError(describeError(error));
    }
  };

  const handleStop = async () => {
    setAudioError(null);

    try {
      await stopAdhan();
      setPlaying(false);
    } catch (error) {
      setAudioError(describeError(error));
    }
  };

  return (
    <SettingsSection
      title="Adhan"
      description="Play a local recording at prayer time. Audio is separate from notifications."
    >
      <SettingRow
        id="adhan-enabled"
        label="Play Adhan"
        description="Off by default. Turning this off stops scheduled playback."
      >
        <Switch
          id="adhan-enabled"
          checked={adhan.enabled}
          onCheckedChange={(enabled) => onChange({ enabled })}
          aria-labelledby="adhan-enabled-label"
        />
      </SettingRow>

      <div className="px-5 py-4">
        <Field>
          <div className="flex items-center justify-between gap-4">
            <FieldLabel htmlFor="adhan-volume">Volume</FieldLabel>
            <output htmlFor="adhan-volume" className="text-sm tabular-nums">
              {adhan.volume}%
            </output>
          </div>
          <input
            id="adhan-volume"
            type="range"
            min="0"
            max="100"
            step="1"
            value={adhan.volume}
            disabled={!adhan.enabled}
            aria-valuetext={`${adhan.volume}%`}
            onChange={(event) =>
              onChange({ volume: Number(event.currentTarget.value) })
            }
            className="w-full cursor-pointer accent-primary disabled:cursor-not-allowed"
          />
          <FieldDescription>
            Preview plays only when requested. Nida's tray menu can stop audio
            while the app is in the background.
          </FieldDescription>
        </Field>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!adhan.enabled || playing}
            onClick={handlePreview}
          >
            <Play aria-hidden="true" />
            Preview Adhan
          </Button>
          {playing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleStop}
            >
              <Square aria-hidden="true" />
              Stop audio
            </Button>
          )}
          {playing && (
            <span role="status" className="text-xs text-muted-foreground">
              Playing now
            </span>
          )}
        </div>
        {audioError && (
          <Alert variant="destructive" className="mt-3">
            <AlertTriangle aria-hidden="true" />
            <AlertDescription>{audioError}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="px-5 py-4">
        <p className="mb-1 text-sm font-medium">Mute Adhan for</p>
        <p className="mb-3 text-xs text-muted-foreground">
          Mute individual prayers without turning off Adhan.
        </p>
        <ItemGroup className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/70">
          {ADHAN_PRAYERS.map(({ id, label }) => {
            const muted = adhan.mutedPrayers.includes(id);

            return (
              <Item key={id} size="sm" role="listitem">
                <ItemContent>
                  <ItemTitle id={`adhan-mute-${id}`}>{label}</ItemTitle>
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
                          : adhan.mutedPrayers.filter(
                              (prayer) => prayer !== id,
                            ),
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
    </SettingsSection>
  );
}
