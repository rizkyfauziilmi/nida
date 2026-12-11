import {
  CALCULATION_METHOD_OPTIONS,
  HIGH_LATITUDE_OPTIONS,
  MADHAB_OPTIONS,
  POLAR_ESTIMATION_OPTIONS,
} from "@/lib/domain/calculation";
import { PRAYER_LABELS } from "@/lib/ipc/prayer";
import type { AppSettings } from "@/lib/ipc/settings";

type SavedField = {
  getValue: (settings: AppSettings) => unknown;
  title: (before: AppSettings, after: AppSettings) => string;
};

const field = <Value>(
  getValue: (settings: AppSettings) => Value,
  title: (value: Value) => string,
): SavedField => ({
  getValue,
  title: (_before, after) => title(getValue(after)),
});

const switchField = (
  getValue: (settings: AppSettings) => boolean,
  label: string,
): SavedField =>
  field(getValue, (enabled) => `${label} ${enabled ? "enabled" : "disabled"}`);

const optionLabel = <Value extends string>(
  options: { value: Value; label: string }[],
  value: Value,
) => options.find((option) => option.value === value)?.label ?? value;

const SAVED_FIELDS: SavedField[] = [
  field(
    (settings) => settings.location,
    (location) => `Location changed to ${location.label}`,
  ),
  field(
    (settings) => settings.calculation.method,
    (value) =>
      `Calculation method changed to ${optionLabel(CALCULATION_METHOD_OPTIONS, value)}`,
  ),
  field(
    (settings) => settings.calculation.madhab,
    (value) =>
      `Asr calculation changed to ${optionLabel(MADHAB_OPTIONS, value)}`,
  ),
  field(
    (settings) => settings.calculation.highLatitudeRule,
    (value) =>
      `High latitude rule changed to ${optionLabel(HIGH_LATITUDE_OPTIONS, value)}`,
  ),
  field(
    (settings) => settings.calculation.polarEstimation,
    (value) =>
      `Polar day/night estimation changed to ${optionLabel(POLAR_ESTIMATION_OPTIONS, value)}`,
  ),
  field(
    (settings) => settings.calculation.rounding,
    (value) =>
      `Rounding changed to ${
        value === null
          ? "Method default"
          : (
              {
                nearest: "Nearest minute",
                up: "Round up",
                none: "No rounding",
              } as const
            )[value]
      }`,
  ),
  field(
    (settings) => settings.calculation.customAngles,
    (value) =>
      value
        ? `Custom angles changed to Fajr ${value.fajr}°, Isha ${value.isha}°`
        : "Custom angles disabled",
  ),
  ...(["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const).map(
    (prayer) =>
      field(
        (settings) => settings.calculation.adjustmentsMinutes[prayer],
        (minutes) =>
          `${PRAYER_LABELS[prayer]} adjustment changed to ${minutes > 0 ? "+" : ""}${minutes} minutes`,
      ),
  ),
  switchField(
    (settings) => settings.notifications.enabled,
    "Prayer notifications",
  ),
  switchField(
    (settings) => settings.notifications.preReminderEnabled,
    "Pre-reminder",
  ),
  field(
    (settings) => settings.notifications.preReminderMinutes,
    (minutes) => `Reminder time changed to ${minutes} minutes before prayer`,
  ),
  switchField((settings) => settings.adhan.enabled, "Play Adhan"),
  field(
    (settings) => settings.adhan.volume,
    (volume) => `Adhan volume changed to ${volume}%`,
  ),
  {
    getValue: (settings) => settings.adhan.mutedPrayers,
    title: (before, after) => {
      const changed = after.adhan.mutedPrayers.filter(
        (prayer) => !before.adhan.mutedPrayers.includes(prayer),
      );
      const unmuted = before.adhan.mutedPrayers.filter(
        (prayer) => !after.adhan.mutedPrayers.includes(prayer),
      );
      const prayer = changed[0] ?? unmuted[0];
      return prayer
        ? `${PRAYER_LABELS[prayer]} Adhan mute ${changed.length ? "enabled" : "disabled"}`
        : "Muted prayers changed";
    },
  },
  switchField(
    (settings) => settings.desktop.startHidden,
    "Start hidden in the system tray",
  ),
  field(
    (settings) => settings.desktop.closeBehavior,
    (value) =>
      `When closing the window changed to ${value === "minimizeToTray" ? "Minimize to tray" : "Quit application"}`,
  ),
];

/** Describe each changed setting, including its resulting value or switch state. */
export function savedSettingsTitle(
  before: AppSettings,
  after: AppSettings,
): string {
  const changed = SAVED_FIELDS.filter(
    ({ getValue }) =>
      JSON.stringify(getValue(before)) !== JSON.stringify(getValue(after)),
  );

  return changed.length
    ? changed.map(({ title }) => title(before, after)).join("; ")
    : "Settings saved";
}
