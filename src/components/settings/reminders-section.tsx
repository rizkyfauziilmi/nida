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
  const preReminderDisabled =
    !notifications.enabled || !notifications.preReminderEnabled;

  return (
    <SettingsSection
      title="Reminders"
      description="Local notifications for prayer times. They keep running while Nida is in the tray."
    >
      <SettingRow
        id="notifications-enabled"
        label="Prayer notifications"
        description="Notify when each prayer begins."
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
        label="Pre-reminder"
        description={
          notifications.enabled
            ? "Also remind me before prayer time."
            : "Turn on prayer notifications first."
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
            Reminder time before prayer
          </FieldLabel>
          <Select
            items={PRE_REMINDER_MINUTES.map((minutes) => ({
              value: String(minutes),
              label: `${minutes} minutes`,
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
                  {minutes} minutes
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {preReminderDisabled
              ? "Turn on pre-reminders to choose a lead time."
              : "Nida reminds you this many minutes before each prayer."}
          </FieldDescription>
        </Field>
      </div>
    </SettingsSection>
  );
}
