import { useMessages } from "@/app/language-context";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  polarEstimationOptions,
  roundingOptions,
} from "@/lib/domain/calculation";
import type { PolarEstimation, Prayer, Rounding } from "@/lib/ipc/prayer";
import type { CalculationPreferences } from "@/lib/ipc/settings";

const PRAYERS: Prayer[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export function CalculationAdvancedFields({
  value,
  idPrefix,
  onChange,
}: {
  value: CalculationPreferences;
  idPrefix: string;
  onChange: (next: Partial<CalculationPreferences>) => void;
}) {
  const messages = useMessages();
  const polarOptions = polarEstimationOptions(messages);
  const roundingValues = roundingOptions(messages);
  const polar = polarOptions.find(
    (option) => option.value === value.polarEstimation,
  );
  const rounding = roundingValues.find(
    (option) => option.value === (value.rounding ?? "default"),
  );

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-polar-estimation`}>
          {messages.calculation.polarLabel}
        </FieldLabel>
        <Select
          items={polarOptions}
          value={value.polarEstimation}
          onValueChange={(next) => {
            if (next !== null) {
              onChange({ polarEstimation: next as PolarEstimation });
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-polar-estimation`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {polarOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{polar?.description}</FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-rounding`}>
          {messages.calculation.roundingLabel}
        </FieldLabel>
        <Select
          items={roundingValues}
          value={value.rounding ?? "default"}
          onValueChange={(next) => {
            if (next !== null) {
              onChange({
                rounding: next === "default" ? null : (next as Rounding),
              });
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-rounding`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roundingValues.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{rounding?.description}</FieldDescription>
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">
          {messages.calculation.adjustmentsLabel}
        </legend>
        <FieldDescription>
          {messages.calculation.adjustmentsBody}
        </FieldDescription>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PRAYERS.map((prayer) => (
            <Field key={prayer}>
              <FieldLabel htmlFor={`${idPrefix}-adjustment-${prayer}`}>
                {messages.calculation.minutesLabel(messages.prayers[prayer])}
              </FieldLabel>
              <Input
                id={`${idPrefix}-adjustment-${prayer}`}
                type="number"
                min={-60}
                max={60}
                step={1}
                value={value.adjustmentsMinutes[prayer]}
                onChange={(event) =>
                  onChange({
                    adjustmentsMinutes: {
                      ...value.adjustmentsMinutes,
                      [prayer]: Number(event.target.value),
                    },
                  })
                }
              />
            </Field>
          ))}
        </div>
      </fieldset>
    </>
  );
}
