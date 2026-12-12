import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/app/language-context";
import { CalculationAdvancedFields } from "@/components/calculation-advanced-fields";
import { CustomAngleFields } from "@/components/custom-angle-fields";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
  highLatitudeOptions,
  madhabOptions,
  methodOptions,
} from "@/lib/domain/calculation";
import type { CalculationMethod } from "@/lib/ipc/prayer";
import type { CalculationPreferences } from "@/lib/ipc/settings";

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
  const messages = useMessages();
  const methods = methodOptions(messages);
  const madhabs = madhabOptions(messages);
  const highLatitudes = highLatitudeOptions(messages);
  const [angleDraft, setAngleDraft] = useState(() => ({
    fajr: value.customAngles ? String(value.customAngles.fajr) : "",
    isha: value.customAngles ? String(value.customAngles.isha) : "",
  }));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const method = methods.find((option) => option.value === value.method);
  const madhab = madhabs.find((option) => option.value === value.madhab);
  const highLatitude = highLatitudes.find(
    (option) => option.value === value.highLatitudeRule,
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
    <CalculationAdvancedFields
      value={value}
      idPrefix={idPrefix}
      onChange={update}
    />
  );

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-method`}>
          {messages.calculation.methodLabel}
        </FieldLabel>
        <Select
          items={methods}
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
            {methods.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{method?.description}</FieldDescription>
      </Field>

      {value.method === "other" && (
        <CustomAngleFields
          idPrefix={idPrefix}
          draft={angleDraft}
          valid={customAnglesValid}
          onChange={updateAngle}
        />
      )}

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-madhab`}>
          {messages.calculation.asrLabel}
        </FieldLabel>
        <Select
          items={madhabs}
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
            {madhabs.map((option) => (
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
          {messages.calculation.highLatitudeLabel}
        </FieldLabel>
        <Select
          items={highLatitudes}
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
            {highLatitudes.map((option) => (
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
          className="rounded-xl border border-border/70 bg-secondary/20 px-4 py-3"
        >
          <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between gap-2 text-left text-sm font-medium select-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            {messages.calculation.advancedSummary}
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[panel-open]/trigger:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p className="mt-1 text-xs text-muted-foreground">
              {messages.calculation.advancedBody}
            </p>
            <div className="mt-4 flex flex-col gap-5">{advancedFields}</div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </FieldGroup>
  );
}
