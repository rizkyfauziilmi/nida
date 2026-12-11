import type { Messages } from "@/lib/i18n";
import type {
  Adjustments,
  CalculationMethod,
  HighLatitudeRule,
  Madhab,
  PolarEstimation,
  Prayer,
  Rounding,
} from "@/lib/ipc/prayer";

type Option<Value extends string> = {
  value: Value;
  label: string;
  description: string;
};

const METHODS: CalculationMethod[] = [
  "muslimWorldLeague",
  "egyptian",
  "karachi",
  "ummAlQura",
  "dubai",
  "moonsightingCommittee",
  "northAmerica",
  "kuwait",
  "qatar",
  "singapore",
  "tehran",
  "turkey",
  "france",
  "algeria",
  "kemenag",
  "other",
];

const MADHABS: Madhab[] = ["shafi", "hanafi"];

const POLAR_ESTIMATIONS: PolarEstimation[] = ["nearestLatitude", "reference45"];

const HIGH_LATITUDE_RULES: HighLatitudeRule[] = [
  "recommended",
  "middleOfTheNight",
  "seventhOfTheNight",
  "twilightAngle",
  "localRelativeEstimation",
];

const ROUNDINGS: (Rounding | "default")[] = [
  "default",
  "nearest",
  "up",
  "none",
];

const PRAYERS: Prayer[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

function options<Value extends string>(
  values: Value[],
  labels: Record<Value, { label: string; description: string }>,
): Option<Value>[] {
  return values.map((value) => ({ value, ...labels[value] }));
}

/** Every named method plus the custom-angle entry. */
export function methodOptions(messages: Messages): Option<CalculationMethod>[] {
  return options(METHODS, messages.calculation.methods);
}

export function madhabOptions(messages: Messages): Option<Madhab>[] {
  return options(MADHABS, messages.calculation.madhab);
}

export function polarEstimationOptions(
  messages: Messages,
): Option<PolarEstimation>[] {
  return options(POLAR_ESTIMATIONS, messages.calculation.polar);
}

export function highLatitudeOptions(
  messages: Messages,
): Option<HighLatitudeRule>[] {
  return options(HIGH_LATITUDE_RULES, messages.calculation.highLatitude);
}

export function roundingOptions(
  messages: Messages,
): Option<Rounding | "default">[] {
  return options(ROUNDINGS, messages.calculation.rounding);
}

export function methodLabel(
  method: CalculationMethod,
  messages: Messages,
): string {
  return messages.calculation.methods[method]?.label ?? method;
}

export function madhabLabel(madhab: Madhab, messages: Messages): string {
  return messages.calculation.madhab[madhab]?.label ?? madhab;
}

export function highLatitudeLabel(
  rule: HighLatitudeRule,
  messages: Messages,
): string {
  return messages.calculation.highLatitude[rule]?.label ?? rule;
}

export function polarEstimationLabel(
  estimation: PolarEstimation,
  messages: Messages,
): string {
  return messages.calculation.polar[estimation]?.label ?? estimation;
}

export function roundingLabel(
  rounding: Rounding | null,
  messages: Messages,
): string {
  return messages.calculation.rounding[rounding ?? "default"].label;
}

/** A one-line summary such as "Fajr -2 min, Isha +3 min" or "None". */
export function adjustmentSummary(
  adjustments: Adjustments,
  messages: Messages,
): string {
  const entries = PRAYERS.filter((prayer) => adjustments[prayer] !== 0).map(
    (prayer) =>
      messages.calculation.adjustmentEntry(
        messages.prayers[prayer],
        adjustments[prayer],
      ),
  );

  return entries.length > 0 ? entries.join(", ") : messages.calculation.none;
}
