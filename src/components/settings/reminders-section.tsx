import { useMessages } from "@/app/language-context";
import {
  SettingRow,
  SettingsSection,
} from "@/components/settings/settings-section";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type {
  NotificationPreferences,
  ReminderMinutes,
} from "@/lib/ipc/settings";

const PRE_REMINDER_MINUTES: ReminderMinutes[] = [5, 10, 15, 30];

export function RemindersSection({
  notifications,
  onChange,
}: {
  notifications: NotificationPreferences;
  onChange: (update: Partial<NotificationPreferences>) => void;
}) {
  const messages = useMessages();
  const preReminderDisabled =
    !notifications.enabled || !notifications.preReminderEnabled;
  const endReminderDisabled =
    !notifications.enabled || !notifications.endReminderEnabled;

  return (
    <SettingsSection
      title={messages.settings.reminders.title}
      description={messages.settings.reminders.description}
    >
      <SettingRow
        id="notifications-enabled"
        label={messages.settings.reminders.enabled}
        description={messages.settings.reminders.enabledBody}
      >
        <Switch
          id="notifications-enabled"
          checked={notifications.enabled}
          onCheckedChange={(enabled) => onChange({ enabled })}
          aria-labelledby="notifications-enabled-label"
        />
      </SettingRow>

      <SettingRow
        id="pre-reminder-enabled"
        label={messages.settings.reminders.preReminder}
        description={
          notifications.enabled
            ? messages.settings.reminders.preReminderOn
            : messages.settings.reminders.preReminderOff
        }
      >
        <Switch
          id="pre-reminder-enabled"
          checked={notifications.preReminderEnabled}
          disabled={!notifications.enabled}
          onCheckedChange={(preReminderEnabled) =>
            onChange({ preReminderEnabled })
          }
          aria-labelledby="pre-reminder-enabled-label"
        />
      </SettingRow>

      <div className="px-5 py-4">
        <Field>
          <FieldLabel htmlFor="pre-reminder-minutes">
            {messages.settings.reminders.leadTime}
          </FieldLabel>
          <Select
            items={PRE_REMINDER_MINUTES.map((minutes) => ({
              value: String(minutes),
              label: messages.settings.reminders.minutes(minutes),
            }))}
            value={String(notifications.preReminderMinutes)}
            onValueChange={(next) => {
              const minutes = PRE_REMINDER_MINUTES.find(
                (option) => String(option) === next,
              );
              if (minutes) {
                onChange({ preReminderMinutes: minutes });
              }
            }}
          >
            <SelectTrigger
              id="pre-reminder-minutes"
              className="w-full"
              disabled={preReminderDisabled}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRE_REMINDER_MINUTES.map((minutes) => (
                <SelectItem key={minutes} value={String(minutes)}>
                  {messages.settings.reminders.minutes(minutes)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {preReminderDisabled
              ? messages.settings.reminders.leadTimeOff
              : messages.settings.reminders.leadTimeBody}
          </FieldDescription>
        </Field>
      </div>

      <SettingRow
        id="end-reminder-enabled"
        label={messages.settings.reminders.endReminder}
        description={
          notifications.enabled
            ? messages.settings.reminders.endReminderOn
            : messages.settings.reminders.endReminderOff
        }
      >
        <Switch
          id="end-reminder-enabled"
          checked={notifications.endReminderEnabled}
          disabled={!notifications.enabled}
          onCheckedChange={(endReminderEnabled) =>
            onChange({ endReminderEnabled })
          }
          aria-labelledby="end-reminder-enabled-label"
        />
      </SettingRow>

      <div className="px-5 py-4">
        <Field>
          <FieldLabel htmlFor="end-reminder-minutes">
            {messages.settings.reminders.endLeadTime}
          </FieldLabel>
          <Select
            items={PRE_REMINDER_MINUTES.map((minutes) => ({
              value: String(minutes),
              label: messages.settings.reminders.minutes(minutes),
            }))}
            value={String(notifications.endReminderMinutes)}
            onValueChange={(next) => {
              const minutes = PRE_REMINDER_MINUTES.find(
                (option) => String(option) === next,
              );
              if (minutes) {
                onChange({ endReminderMinutes: minutes });
              }
            }}
          >
            <SelectTrigger
              id="end-reminder-minutes"
              className="w-full"
              disabled={endReminderDisabled}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRE_REMINDER_MINUTES.map((minutes) => (
                <SelectItem key={minutes} value={String(minutes)}>
                  {messages.settings.reminders.minutes(minutes)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {endReminderDisabled
              ? messages.settings.reminders.endLeadTimeOff
              : messages.settings.reminders.endLeadTimeBody}
          </FieldDescription>
        </Field>
      </div>
    </SettingsSection>
  );
}
