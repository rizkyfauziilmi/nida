import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  HIGH_LATITUDE_OPTIONS,
  MADHAB_OPTIONS,
  METHOD_OPTIONS,
} from "@/lib/calculation";
import type { CalculationPreferences } from "@/lib/settings";

export function CalculationStep({
  value,
  onChange,
}: {
  value: CalculationPreferences;
  onChange: (value: CalculationPreferences) => void;
}) {
  const method = METHOD_OPTIONS.find((option) => option.value === value.method);
  const madhab = MADHAB_OPTIONS.find((option) => option.value === value.madhab);
  const highLatitude = HIGH_LATITUDE_OPTIONS.find(
    (option) => option.value === value.highLatitudeRule,
  );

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

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="calculation-method">
            Calculation method
          </FieldLabel>
          <Select
            items={METHOD_OPTIONS}
            value={value.method}
            onValueChange={(next) => {
              if (next !== null) {
                onChange({ ...value, method: next });
              }
            }}
          >
            <SelectTrigger id="calculation-method" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHOD_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {method?.description ?? "Custom calculation angles."}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="calculation-madhab">Asr calculation</FieldLabel>
          <Select
            items={MADHAB_OPTIONS}
            value={value.madhab}
            onValueChange={(next) => {
              if (next !== null) {
                onChange({ ...value, madhab: next });
              }
            }}
          >
            <SelectTrigger id="calculation-madhab" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MADHAB_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {madhab?.description ?? "Juristic method for Asr."}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="calculation-high-latitude">
            High latitude rule
          </FieldLabel>
          <Select
            items={HIGH_LATITUDE_OPTIONS}
            value={value.highLatitudeRule}
            onValueChange={(next) => {
              if (next !== null) {
                onChange({ ...value, highLatitudeRule: next });
              }
            }}
          >
            <SelectTrigger id="calculation-high-latitude" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HIGH_LATITUDE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {highLatitude?.description ??
              "Used when Fajr or Isha cannot be calculated from the sun."}
          </FieldDescription>
        </Field>
      </FieldGroup>
    </div>
  );
}
