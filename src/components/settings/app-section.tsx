import { AlertTriangle, Monitor, Moon, Sun } from "lucide-react";
import {
  SettingRow,
  SettingsSection,
} from "@/components/settings/settings-section";
import { useTheme } from "@/components/theme-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { DesktopPreferences, WindowCloseBehavior } from "@/lib/settings";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function AppSection({
  desktop,
  onDesktopChange,
  launchAtLogin,
  launchSaving,
  onLaunchChange,
  launchError,
}: {
  desktop: DesktopPreferences;
  onDesktopChange: (update: Partial<DesktopPreferences>) => void;
  launchAtLogin: boolean | null;
  launchSaving: boolean;
  onLaunchChange: (enabled: boolean) => void;
  launchError: string | null;
}) {
  const { theme, setTheme } = useTheme();

  return (
    <SettingsSection
      title="App"
      description="Appearance, startup, and what happens when you close the window."
    >
      <div className="px-5 py-4">
        <p className="mb-2 text-sm font-medium">Theme</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {THEMES.map((option) => {
            const Icon = option.icon;
            const active = theme === option.value;

            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => setTheme(option.value)}
              >
                <Icon aria-hidden="true" />
                {option.label}
              </Button>
            );
          })}
        </div>
        <FieldDescription>
          Follow the system theme or pick one.
        </FieldDescription>
      </div>

      <SettingRow
        id="launch-at-login"
        label="Launch at login"
        description={
          launchAtLogin === null
            ? "Checking how this computer starts Nida…"
            : "Keeps prayer reminders running after you sign in."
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
        label="Start hidden in the system tray"
        description={
          launchAtLogin === true
            ? "Hide the window when Nida starts at login."
            : "Turn on Launch at login first."
        }
      >
        <Switch
          id="start-hidden"
          checked={desktop.startHidden}
          disabled={launchAtLogin !== true}
          onCheckedChange={(startHidden) => onDesktopChange({ startHidden })}
          aria-labelledby="start-hidden-label"
        />
      </SettingRow>

      {launchError && (
        <div className="px-5 py-3">
          <Alert variant="destructive">
            <AlertTriangle aria-hidden="true" />
            <AlertDescription>{launchError}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="px-5 py-4">
        <Field>
          <FieldLabel htmlFor="close-behavior">
            When closing the window
          </FieldLabel>
          <Select
            items={[
              { value: "minimizeToTray", label: "Minimize to tray" },
              { value: "quitApplication", label: "Quit application" },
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
              <SelectItem value="minimizeToTray">Minimize to tray</SelectItem>
              <SelectItem value="quitApplication">Quit application</SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription>
            {desktop.closeBehavior === "minimizeToTray"
              ? "Reminders and Adhan keep running in the tray."
              : "Reminders and Adhan stop when you quit."}
          </FieldDescription>
        </Field>
      </div>
    </SettingsSection>
  );
}
