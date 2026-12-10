import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CustomAngleFields({
  idPrefix,
  draft,
  valid,
  onChange,
}: {
  idPrefix: string;
  draft: { fajr: string; isha: string };
  valid: boolean;
  onChange: (prayer: "fajr" | "isha", next: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(["fajr", "isha"] as const).map((prayer) => (
        <Field key={prayer} data-invalid={!valid}>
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
            value={draft[prayer]}
            onChange={(event) => onChange(prayer, event.target.value)}
            aria-describedby={`${idPrefix}-angle-description`}
            aria-invalid={valid ? undefined : true}
          />
        </Field>
      ))}
      {valid ? (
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
  );
}
