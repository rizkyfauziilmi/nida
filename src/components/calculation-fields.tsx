import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CALCULATION_METHOD_OPTIONS,
  HIGH_LATITUDE_OPTIONS,
  MADHAB_OPTIONS,
  POLAR_ESTIMATION_OPTIONS,
} from "@/lib/domain/calculation";
import type {
  CalculationMethod,
  PolarEstimation,
  Prayer,
  Rounding,
} from "@/lib/ipc/prayer";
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

function parseAngles(input: { fajr: string; isha: string }) {
  if (!input.fajr.trim() || !input.isha.trim()) {
    return null;
  }

  const fajr = Number(input.fajr);
  const isha = Number(input.isha);
  if (
    !Number.isFinite(fajr) ||
    !Number.isFinite(isha) ||
    fajr < 0 ||
    fajr > 30 ||
    isha < 0 ||
    isha > 30
  ) {
    return null;
  }

  return { fajr, isha };
}

export function CalculationFields({
  value,
  onChange,
  idPrefix = "calculation",
  advancedMode = "inline",
}: {
  value: CalculationPreferences;
  onChange: (value: CalculationPreferences) => void;
  idPrefix?: string;
  advancedMode?: "inline" | "disclosure";
}) {
  const [angleDraft, setAngleDraft] = useState(() => ({
    fajr: value.customAngles ? String(value.customAngles.fajr) : "",
    isha: value.customAngles ? String(value.customAngles.isha) : "",
  }));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const method = CALCULATION_METHOD_OPTIONS.find(
    (option) => option.value === value.method,
  );
  const madhab = MADHAB_OPTIONS.find((option) => option.value === value.madhab);
  const highLatitude = HIGH_LATITUDE_OPTIONS.find(
    (option) => option.value === value.highLatitudeRule,
  );
  const polar = POLAR_ESTIMATION_OPTIONS.find(
    (option) => option.value === value.polarEstimation,
  );
  const rounding = ROUNDING_OPTIONS.find(
    (option) => option.value === (value.rounding ?? "default"),
  );
  const customAnglesValid = parseAngles(angleDraft) !== null;

  const update = (next: Partial<CalculationPreferences>) => {
    onChange({ ...value, ...next });
  };

  const updateAngle = (prayer: "fajr" | "isha", next: string) => {
    const nextDraft = { ...angleDraft, [prayer]: next };
    setAngleDraft(nextDraft);
    update({ customAngles: parseAngles(nextDraft) });
  };

  const advancedFields = (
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
              update({ polarEstimation: next as PolarEstimation });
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
              update({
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
                  update({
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

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-method`}>
          Calculation method
        </FieldLabel>
        <Select
          items={CALCULATION_METHOD_OPTIONS}
          value={value.method}
          onValueChange={(next) => {
            if (next !== null) {
              const customAngles =
                next === "other" ? parseAngles(angleDraft) : null;
              update({
                method: next as CalculationMethod,
                customAngles,
              });
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-method`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CALCULATION_METHOD_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{method?.description}</FieldDescription>
      </Field>

      {value.method === "other" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(["fajr", "isha"] as const).map((prayer) => (
            <Field key={prayer} data-invalid={!customAnglesValid}>
              <FieldLabel htmlFor={`${idPrefix}-angle-${prayer}`}>
                {prayer === "fajr" ? "Fajr" : "Isha"} angle
              </FieldLabel>
              <Input
                id={`${idPrefix}-angle-${prayer}`}
                type="number"
                min={0}
                max={30}
                step="any"
                required
                value={angleDraft[prayer]}
                onChange={(event) => updateAngle(prayer, event.target.value)}
                aria-describedby={`${idPrefix}-angle-description`}
                aria-invalid={customAnglesValid ? undefined : true}
              />
            </Field>
          ))}
          {customAnglesValid ? (
            <FieldDescription
              id={`${idPrefix}-angle-description`}
              className="sm:col-span-2"
            >
              Enter both Fajr and Isha twilight angles between 0 and 30 degrees.
            </FieldDescription>
          ) : (
            <FieldError
              id={`${idPrefix}-angle-description`}
              className="sm:col-span-2"
            >
              Enter both Fajr and Isha twilight angles between 0 and 30 degrees.
            </FieldError>
          )}
        </div>
      )}

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-madhab`}>Asr calculation</FieldLabel>
        <Select
          items={MADHAB_OPTIONS}
          value={value.madhab}
          onValueChange={(next) => {
            if (next !== null) {
              update({ madhab: next });
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-madhab`} className="w-full">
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
        <FieldDescription>{madhab?.description}</FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-high-latitude`}>
          High latitude rule
        </FieldLabel>
        <Select
          items={HIGH_LATITUDE_OPTIONS}
          value={value.highLatitudeRule}
          onValueChange={(next) => {
            if (next !== null) {
              update({ highLatitudeRule: next });
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-high-latitude`} className="w-full">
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
        <FieldDescription>{highLatitude?.description}</FieldDescription>
      </Field>

      {advancedMode === "inline" ? (
        advancedFields
      ) : (
        <Collapsible
          open={advancedOpen}
          onOpenChange={setAdvancedOpen}
          className="rounded-lg border border-border/70 bg-muted/20 px-4 py-3"
        >
          <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between gap-2 text-left text-sm font-medium select-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Advanced calculation
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[panel-open]/trigger:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p className="mt-1 text-xs text-muted-foreground">
              Polar estimation, rounding, and per-prayer adjustments. Leave
              these alone unless your community has specific guidance.
            </p>
            <div className="mt-4 flex flex-col gap-5">{advancedFields}</div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </FieldGroup>
  );
}
