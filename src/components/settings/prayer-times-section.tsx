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
  return (
    <SettingsSection
      title="Prayer times"
      description="Choose the calculation method and the details that affect each time."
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
