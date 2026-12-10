import { AdhanMuteList } from "@/components/settings/adhan-mute-list";
import { AdhanPreview } from "@/components/settings/adhan-preview";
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

      <AdhanPreview
        volume={adhan.volume}
        enabled={adhan.enabled}
        onVolumeChange={(volume) => onChange({ volume })}
      />

      <AdhanMuteList adhan={adhan} onChange={onChange} />
    </SettingsSection>
  );
}
