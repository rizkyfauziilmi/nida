import { useMessages } from "@/app/language-context";
import { AppearanceFields } from "@/components/settings/appearance-fields";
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
import type { Language } from "@/lib/i18n";
import type {
  DesktopPreferences,
  WindowCloseBehavior,
} from "@/lib/ipc/settings";

export function AppSection({
  desktop,
  onDesktopChange,
  language,
  onLanguageChange,
  launchAtLogin,
  launchSaving,
  onLaunchChange,
}: {
  desktop: DesktopPreferences;
  onDesktopChange: (update: Partial<DesktopPreferences>) => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
  launchAtLogin: boolean | null;
  launchSaving: boolean;
  onLaunchChange: (enabled: boolean) => void;
}) {
  const messages = useMessages();

  return (
    <SettingsSection
      title={messages.settings.app.title}
      description={messages.settings.app.description}
    >
      <AppearanceFields
        language={language}
        onLanguageChange={onLanguageChange}
      />

      <SettingRow
        id="launch-at-login"
        label={messages.settings.app.launchAtLogin}
        description={
          launchAtLogin === null
            ? messages.settings.app.launchAtLoginChecking
            : messages.settings.app.launchAtLoginBody
        }
      >
        <Switch
          id="launch-at-login"
          checked={launchAtLogin ?? false}
          onCheckedChange={onLaunchChange}
          disabled={launchAtLogin === null || launchSaving}
          aria-labelledby="launch-at-login-label"
        />
      </SettingRow>

      <SettingRow
        id="start-hidden"
        label={messages.settings.app.startHidden}
        description={messages.settings.app.startHiddenBody}
      >
        <Switch
          id="start-hidden"
          checked={desktop.startHidden}
          onCheckedChange={(startHidden) => onDesktopChange({ startHidden })}
          aria-labelledby="start-hidden-label"
        />
      </SettingRow>

      <div className="px-5 py-4">
        <Field>
          <FieldLabel htmlFor="close-behavior">
            {messages.settings.app.closeBehavior}
          </FieldLabel>
          <Select
            items={[
              {
                value: "minimizeToTray",
                label: messages.settings.app.closeBehaviorMinimize,
              },
              {
                value: "quitApplication",
                label: messages.settings.app.closeBehaviorQuit,
              },
            ]}
            value={desktop.closeBehavior}
            onValueChange={(next) => {
              if (next === "minimizeToTray" || next === "quitApplication") {
                onDesktopChange({ closeBehavior: next as WindowCloseBehavior });
              }
            }}
          >
            <SelectTrigger id="close-behavior" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="minimizeToTray">
                {messages.settings.app.closeBehaviorMinimize}
              </SelectItem>
              <SelectItem value="quitApplication">
                {messages.settings.app.closeBehaviorQuit}
              </SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription>
            {desktop.closeBehavior === "minimizeToTray"
              ? messages.settings.app.closeBehaviorMinimizeBody
              : messages.settings.app.closeBehaviorQuitBody}
          </FieldDescription>
        </Field>
      </div>
    </SettingsSection>
  );
}
