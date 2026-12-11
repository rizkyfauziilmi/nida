import { useMessages } from "@/app/language-context";
import { CalculationFields } from "@/components/calculation-fields";
import type { CalculationPreferences } from "@/lib/ipc/settings";

export function CalculationStep({
  value,
  onChange,
}: {
  value: CalculationPreferences;
  onChange: (value: CalculationPreferences) => void;
}) {
  const messages = useMessages();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {messages.onboarding.calculationTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.onboarding.calculationBody}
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
