import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { POLAR_ESTIMATION_OPTIONS } from "@/lib/domain/calculation";
import type { PolarEstimation, Prayer, Rounding } from "@/lib/ipc/prayer";
import type { CalculationPreferences } from "@/lib/ipc/settings";

const ROUNDING_OPTIONS: {
  value: Rounding | "default";
  label: string;
  description: string;
}[] = [
  {
    value: "default",
    label: "Method default",
    description:
      "Use the rounding behavior of the selected calculation method.",
  },
  {
    value: "nearest",
    label: "Nearest minute",
    description: "Round each calculated time to the nearest minute.",
  },
  {
    value: "up",
    label: "Round up",
    description: "Round each calculated time up to the next minute.",
  },
  {
    value: "none",
    label: "No rounding",
    description: "Keep the calculated seconds without rounding.",
  },
];

const PRAYERS: { value: Prayer; label: string }[] = [
  { value: "fajr", label: "Fajr" },
  { value: "sunrise", label: "Sunrise" },
  { value: "dhuhr", label: "Dhuhr" },
  { value: "asr", label: "Asr" },
  { value: "maghrib", label: "Maghrib" },
  { value: "isha", label: "Isha" },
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
  const polar = POLAR_ESTIMATION_OPTIONS.find(
    (option) => option.value === value.polarEstimation,
  );
  const rounding = ROUNDING_OPTIONS.find(
    (option) => option.value === (value.rounding ?? "default"),
  );

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-polar-estimation`}>
          Polar day/night estimation
        </FieldLabel>
        <Select
          items={POLAR_ESTIMATION_OPTIONS}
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
            {POLAR_ESTIMATION_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{polar?.description}</FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-rounding`}>Rounding</FieldLabel>
        <Select
          items={ROUNDING_OPTIONS}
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
            {ROUNDING_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{rounding?.description}</FieldDescription>
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Per-prayer adjustments</legend>
        <FieldDescription>
          Move a prayer time earlier or later by up to 60 minutes. Positive
          values move it later; negative values move it earlier.
        </FieldDescription>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PRAYERS.map((prayer) => (
            <Field key={prayer.value}>
              <FieldLabel htmlFor={`${idPrefix}-adjustment-${prayer.value}`}>
                {prayer.label} (min)
              </FieldLabel>
              <Input
                id={`${idPrefix}-adjustment-${prayer.value}`}
                type="number"
                min={-60}
                max={60}
                step={1}
                value={value.adjustmentsMinutes[prayer.value]}
                onChange={(event) =>
                  onChange({
                    adjustmentsMinutes: {
                      ...value.adjustmentsMinutes,
                      [prayer.value]: Number(event.target.value),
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
