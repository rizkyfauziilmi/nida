import { CalculationFields } from "@/components/calculation-fields";
import type { CalculationPreferences } from "@/lib/ipc/settings";

export function CalculationStep({
  value,
  onChange,
}: {
  value: CalculationPreferences;
  onChange: (value: CalculationPreferences) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          How should we calculate?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Nida uses the Muslim World League method and the Shafi'i Asr by
          default. Change them if your community follows something else.
        </p>
      </div>
      <CalculationFields
        idPrefix="onboarding-calculation"
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
