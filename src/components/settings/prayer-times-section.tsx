import { useMessages } from "@/app/language-context";
import { CalculationFields } from "@/components/calculation-fields";
import { SettingsSection } from "@/components/settings/settings-section";
import type { CalculationPreferences } from "@/lib/ipc/settings";

export function PrayerTimesSection({
  calculation,
  onChange,
}: {
  calculation: CalculationPreferences;
  onChange: (calculation: CalculationPreferences) => void;
}) {
  const messages = useMessages();

  return (
    <SettingsSection
      title={messages.settings.prayerTimes.title}
      description={messages.settings.prayerTimes.description}
    >
      <div className="p-5">
        <CalculationFields
          idPrefix="settings-calculation"
          value={calculation}
          onChange={onChange}
          advancedMode="disclosure"
        />
      </div>
    </SettingsSection>
  );
}
