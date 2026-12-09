import {
  type Adjustments,
  type CalculationMethod,
  type HighLatitudeRule,
  type Madhab,
  type PolarEstimation,
  PRAYER_LABELS,
  type Prayer,
  type Rounding,
} from "@/lib/ipc/prayer";

type Option<Value extends string> = {
  value: Value;
  label: string;
  description: string;
};

/** Named calculation methods. */
export const METHOD_OPTIONS: Option<CalculationMethod>[] = [
  {
    value: "muslimWorldLeague",
    label: "Muslim World League",
    description: "Nida's default and a common choice worldwide.",
  },
  {
    value: "egyptian",
    label: "Egyptian General Authority",
    description: "Widely used in Egypt and parts of Africa.",
  },
  {
    value: "karachi",
    label: "University of Islamic Sciences, Karachi",
    description: "Common in Pakistan and South Asia.",
  },
  {
    value: "ummAlQura",
    label: "Umm al-Qura, Makkah",
    description: "The official method in Saudi Arabia.",
  },
  {
    value: "dubai",
    label: "Dubai",
    description: "The method used in the United Arab Emirates.",
  },
  {
    value: "moonsightingCommittee",
    label: "Moonsighting Committee",
    description: "A seasonally adjusted method.",
  },
  {
    value: "northAmerica",
    label: "ISNA (North America)",
    description: "Common in the United States and Canada.",
  },
  {
    value: "kuwait",
    label: "Kuwait",
    description: "The method used in Kuwait.",
  },
  {
    value: "qatar",
    label: "Qatar",
    description: "The method used in Qatar.",
  },
  {
    value: "singapore",
    label: "Singapore",
    description: "The method used in Singapore.",
  },
  {
    value: "tehran",
    label: "Tehran",
    description: "Common in Iran.",
  },
  {
    value: "turkey",
    label: "Turkey (Diyanet)",
    description: "The method used by the Turkish Diyanet.",
  },
  {
    value: "france",
    label: "France (UOIF)",
    description: "Common among French Muslim communities.",
  },
  {
    value: "algeria",
    label: "Algeria",
    description: "The method used in Algeria.",
  },
  {
    value: "kemenag",
    label: "Kemenag RI",
    description:
      "Indonesia's Ministry of Religious Affairs: 20° Fajr, 18° Isha, and a two-minute safety margin.",
  },
];

export const CALCULATION_METHOD_OPTIONS: Option<CalculationMethod>[] = [
  ...METHOD_OPTIONS,
  {
    value: "other",
    label: "Custom angles",
    description: "Set custom Fajr and Isha twilight angles.",
  },
];

export const MADHAB_OPTIONS: Option<Madhab>[] = [
  {
    value: "shafi",
    label: "Shafi'i",
    description: "The standard Asr calculation, used by most schools.",
  },
  {
    value: "hanafi",
    label: "Hanafi",
    description: "A later Asr time.",
  },
];

export const POLAR_ESTIMATION_OPTIONS: Option<PolarEstimation>[] = [
  {
    value: "nearestLatitude",
    label: "Nearest latitude",
    description: "Estimate times using the nearest latitude with a normal day.",
  },
  {
    value: "reference45",
    label: "45° reference latitude",
    description:
      "Estimate times using a fixed 45° latitude in the same hemisphere.",
  },
];

export const HIGH_LATITUDE_OPTIONS: Option<HighLatitudeRule>[] = [
  {
    value: "recommended",
    label: "Recommended",
    description: "Picks a rule from the latitude. Best for most people.",
  },
  {
    value: "middleOfTheNight",
    label: "Middle of the night",
    description: "Splits the night between sunset and dawn.",
  },
  {
    value: "seventhOfTheNight",
    label: "One seventh of the night",
    description: "Uses the first and last seventh of the night.",
  },
  {
    value: "twilightAngle",
    label: "Twilight angle",
    description: "Keeps the method's Fajr and Isha angles when possible.",
  },
  {
    value: "localRelativeEstimation",
    label: "Local relative estimation",
    description: "Estimates from the nearest normal day.",
  },
];

const ROUNDING_LABELS: Record<Rounding, string> = {
  nearest: "Nearest minute",
  up: "Round up",
  none: "No rounding",
};

export function methodLabel(method: CalculationMethod): string {
  return (
    CALCULATION_METHOD_OPTIONS.find((option) => option.value === method)
      ?.label ?? method
  );
}

export function madhabLabel(madhab: Madhab): string {
  return (
    MADHAB_OPTIONS.find((option) => option.value === madhab)?.label ?? madhab
  );
}

export function highLatitudeLabel(rule: HighLatitudeRule): string {
  return (
    HIGH_LATITUDE_OPTIONS.find((option) => option.value === rule)?.label ?? rule
  );
}

export function polarEstimationLabel(estimation: PolarEstimation): string {
  return (
    POLAR_ESTIMATION_OPTIONS.find((option) => option.value === estimation)
      ?.label ?? estimation
  );
}

export function roundingLabel(rounding: Rounding | null): string {
  if (!rounding) {
    return "Method default";
  }

  return ROUNDING_LABELS[rounding];
}

/** A one-line summary such as "Fajr -2 min, Isha +3 min" or "None". */
export function adjustmentSummary(adjustments: Adjustments): string {
  const entries = (Object.keys(PRAYER_LABELS) as Prayer[])
    .filter((prayer) => adjustments[prayer] !== 0)
    .map((prayer) => {
      const value = adjustments[prayer];

      return `${PRAYER_LABELS[prayer]} ${value > 0 ? "+" : ""}${value} min`;
    });

  return entries.length > 0 ? entries.join(", ") : "None";
}
