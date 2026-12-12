import { useMessages } from "@/app/language-context";
import { AdhanMuteList } from "@/components/settings/adhan-mute-list";
import { AdhanPreview } from "@/components/settings/adhan-preview";
import { AdhanSound } from "@/components/settings/adhan-sound";
import {
  SettingRow,
  SettingsSection,
} from "@/components/settings/settings-section";
import { Switch } from "@/components/ui/switch";
import type { AdhanPreferences } from "@/lib/ipc/settings";

export function AdhanSection({
  adhan,
  onChange,
}: {
  adhan: AdhanPreferences;
  onChange: (update: Partial<AdhanPreferences>) => void;
}) {
  const messages = useMessages();

  return (
    <SettingsSection
      title={messages.settings.adhan.title}
      description={messages.settings.adhan.description}
    >
      <SettingRow
        id="adhan-enabled"
        label={messages.settings.adhan.enabled}
        description={messages.settings.adhan.enabledBody}
      >
        <Switch
          id="adhan-enabled"
          checked={adhan.enabled}
          onCheckedChange={(enabled) => onChange({ enabled })}
          aria-labelledby="adhan-enabled-label"
        />
      </SettingRow>

      <SettingRow
        id="adhan-fade-in"
        label={messages.settings.adhan.fadeIn}
        description={
          adhan.enabled
            ? messages.settings.adhan.fadeInBody
            : messages.settings.adhan.fadeInOff
        }
      >
        <Switch
          id="adhan-fade-in"
          checked={adhan.fadeIn}
          disabled={!adhan.enabled}
          onCheckedChange={(fadeIn) => onChange({ fadeIn })}
          aria-labelledby="adhan-fade-in-label"
        />
      </SettingRow>

      <SettingRow
        id="adhan-pause-media"
        label={messages.settings.adhan.pauseMedia}
        description={
          adhan.enabled
            ? messages.settings.adhan.pauseMediaBody
            : messages.settings.adhan.pauseMediaOff
        }
      >
        <Switch
          id="adhan-pause-media"
          checked={adhan.pauseMedia}
          disabled={!adhan.enabled}
          onCheckedChange={(pauseMedia) => onChange({ pauseMedia })}
          aria-labelledby="adhan-pause-media-label"
        />
      </SettingRow>

      <AdhanPreview
        volume={adhan.volume}
        sound={adhan.customSound}
        enabled={adhan.enabled}
        fadeIn={adhan.fadeIn}
        onVolumeChange={(volume) => onChange({ volume })}
      />

      <AdhanSound adhan={adhan} enabled={adhan.enabled} onChange={onChange} />

      <AdhanMuteList adhan={adhan} onChange={onChange} />
    </SettingsSection>
  );
}
