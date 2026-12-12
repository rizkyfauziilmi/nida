import {
  highLatitudeLabel,
  madhabLabel,
  methodLabel,
  polarEstimationLabel,
  roundingLabel,
} from "@/lib/domain/calculation";
import { LANGUAGE_NAMES, type Messages } from "@/lib/i18n";
import type { AppSettings } from "@/lib/ipc/settings";

type SavedField = {
  getValue: (settings: AppSettings) => unknown;
  title: (
    before: AppSettings,
    after: AppSettings,
    messages: Messages,
  ) => string;
};

const toggle = (
  getValue: (settings: AppSettings) => boolean,
  label: (messages: Messages) => string,
): SavedField => ({
  getValue,
  title: (_before, after, messages) =>
    messages.settings.savedFields.toggle(label(messages), getValue(after)),
});

const PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;

/** Describe each changed setting, including its resulting value or switch state. */
export function savedSettingsTitle(
  before: AppSettings,
  after: AppSettings,
  messages: Messages,
): string {
  const changed = savedFields(messages).filter(
    ({ getValue }) =>
      JSON.stringify(getValue(before)) !== JSON.stringify(getValue(after)),
  );

  return changed.length
    ? changed.map(({ title }) => title(before, after, messages)).join("; ")
    : messages.settings.save.saved;
}

function savedFields(messages: Messages): SavedField[] {
  const fields = messages.settings.savedFields;

  return [
    {
      getValue: (settings) => settings.location,
      title: (_before, after) => fields.location(after.location.label),
    },
    {
      getValue: (settings) => settings.language,
      title: (_before, after) =>
        fields.language(LANGUAGE_NAMES[after.language]),
    },
    {
      getValue: (settings) => settings.calculation.method,
      title: (_before, after) =>
        fields.method(methodLabel(after.calculation.method, messages)),
    },
    {
      getValue: (settings) => settings.calculation.madhab,
      title: (_before, after) =>
        fields.madhab(madhabLabel(after.calculation.madhab, messages)),
    },
    {
      getValue: (settings) => settings.calculation.highLatitudeRule,
      title: (_before, after) =>
        fields.highLatitude(
          highLatitudeLabel(after.calculation.highLatitudeRule, messages),
        ),
    },
    {
      getValue: (settings) => settings.calculation.polarEstimation,
      title: (_before, after) =>
        fields.polar(
          polarEstimationLabel(after.calculation.polarEstimation, messages),
        ),
    },
    {
      getValue: (settings) => settings.calculation.rounding,
      title: (_before, after) =>
        fields.rounding(roundingLabel(after.calculation.rounding, messages)),
    },
    {
      getValue: (settings) => settings.calculation.customAngles,
      title: (_before, after) =>
        after.calculation.customAngles
          ? fields.customAngles(
              after.calculation.customAngles.fajr,
              after.calculation.customAngles.isha,
            )
          : fields.customAnglesOff,
    },
    ...PRAYERS.map((prayer) => ({
      getValue: (settings: AppSettings) =>
        settings.calculation.adjustmentsMinutes[prayer],
      title: (_before: AppSettings, after: AppSettings) =>
        fields.adjustment(
          messages.prayers[prayer],
          after.calculation.adjustmentsMinutes[prayer],
        ),
    })),
    toggle(
      (settings) => settings.notifications.enabled,
      (messages) => messages.settings.reminders.enabled,
    ),
    toggle(
      (settings) => settings.notifications.preReminderEnabled,
      (messages) => messages.settings.reminders.preReminder,
    ),
    {
      getValue: (settings) => settings.notifications.preReminderMinutes,
      title: (_before, after) =>
        fields.preReminderMinutes(after.notifications.preReminderMinutes),
    },
    toggle(
      (settings) => settings.notifications.endReminderEnabled,
      (messages) => messages.settings.reminders.endReminder,
    ),
    {
      getValue: (settings) => settings.notifications.endReminderMinutes,
      title: (_before, after) =>
        fields.endReminderMinutes(after.notifications.endReminderMinutes),
    },
    toggle(
      (settings) => settings.adhan.enabled,
      (messages) => messages.settings.adhan.enabled,
    ),
    toggle(
      (settings) => settings.adhan.fadeIn,
      (messages) => messages.settings.adhan.fadeIn,
    ),
    toggle(
      (settings) => settings.adhan.pauseMedia,
      (messages) => messages.settings.adhan.pauseMedia,
    ),
    {
      getValue: (settings) => settings.adhan.volume,
      title: (_before, after) => fields.volume(after.adhan.volume),
    },
    {
      getValue: (settings) => settings.adhan.customSound,
      title: (_before, after) => fields.sound(after.adhan.customSound !== null),
    },
    {
      getValue: (settings) => settings.adhan.mutedPrayers,
      title: (before, after) => {
        const muted = after.adhan.mutedPrayers.filter(
          (prayer) => !before.adhan.mutedPrayers.includes(prayer),
        );
        const unmuted = before.adhan.mutedPrayers.filter(
          (prayer) => !after.adhan.mutedPrayers.includes(prayer),
        );
        const prayer = muted[0] ?? unmuted[0];

        return prayer
          ? fields.mute(messages.prayers[prayer], muted.length > 0)
          : fields.mutedChanged;
      },
    },
    toggle(
      (settings) => settings.desktop.startHidden,
      (messages) => messages.settings.app.startHidden,
    ),
    {
      getValue: (settings) => settings.desktop.closeBehavior,
      title: (_before, after) =>
        fields.closeBehavior(
          after.desktop.closeBehavior === "minimizeToTray"
            ? messages.settings.app.closeBehaviorMinimize
            : messages.settings.app.closeBehaviorQuit,
        ),
    },
  ];
}
