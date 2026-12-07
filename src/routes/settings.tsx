import {
  MapPin,
  Monitor,
  Moon,
  Power,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { CalculationFields } from "@/components/calculation-fields";
import { useTheme } from "@/components/theme-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import {
  getAdhanPlaying,
  getLaunchAtLogin,
  previewAdhan,
  setLaunchAtLogin,
  stopAdhan,
} from "@/lib/desktop";
import { describeError } from "@/lib/errors";
import type {
  AdhanPrayer,
  AdhanPreferences,
  DesktopPreferences,
  LocationSelection,
  NotificationPreferences,
  ReminderMinutes,
} from "@/lib/settings";
import { LocationStep } from "@/onboarding/location-step";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const PRE_REMINDER_MINUTES: ReminderMinutes[] = [5, 10, 15, 30];
const ADHAN_PRAYERS: { id: AdhanPrayer; label: string }[] = [
  { id: "fajr", label: "Fajr" },
  { id: "dhuhr", label: "Dhuhr" },
  { id: "asr", label: "Asr" },
  { id: "maghrib", label: "Maghrib" },
  { id: "isha", label: "Isha" },
];
type SettingsGroup =
  | "location"
  | "calculation"
  | "notifications"
  | "adhan"
  | "startup";
const SETTINGS_GROUP_LABELS: Record<SettingsGroup, string> = {
  location: "Location",
  calculation: "Calculation settings",
  notifications: "Notification settings",
  adhan: "Adhan audio settings",
  startup: "Startup settings",
};

export function SettingsRoute() {
  const { settings, save, reset } = useSettings();
  const { theme, setTheme } = useTheme();
  const [draft, setDraft] = useState(settings);
  const draftRef = useRef(draft);
  const savedRef = useRef(settings);
  const lastAttemptedRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [resetting, setResetting] = useState(false);
  const [launchAtLogin, setLaunchAtLoginState] = useState<boolean | null>(null);
  const [savingStartup, setSavingStartup] = useState(false);
  const [adhanPlaying, setAdhanPlaying] = useState(false);

  const updateSettings = (
    group: SettingsGroup,
    update: (current: typeof settings) => typeof settings,
  ) => {
    const next = update(draftRef.current);
    draftRef.current = next;
    setDraft(next);
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      const latest = draftRef.current;
      const incompleteCustomAngles =
        latest.calculation.method === "other" &&
        latest.calculation.customAngles === null;
      const next = incompleteCustomAngles
        ? { ...latest, calculation: savedRef.current.calculation }
        : latest;
      const snapshot = JSON.stringify(next);
      if (
        snapshot === lastAttemptedRef.current ||
        snapshot === JSON.stringify(savedRef.current)
      ) {
        return;
      }

      lastAttemptedRef.current = snapshot;
      try {
        const saved = await save(next);
        savedRef.current = saved;
        if (draftRef.current === latest && !incompleteCustomAngles) {
          draftRef.current = saved;
          setDraft(saved);
        }
        toast.add({
          id: `settings-${group}-feedback`,
          title: incompleteCustomAngles
            ? "Other settings saved"
            : `${SETTINGS_GROUP_LABELS[group]} saved`,
          type: "success",
        });
      } catch (error) {
        toast.add({
          id: `settings-${group}-feedback`,
          title: `${SETTINGS_GROUP_LABELS[group]} could not be saved`,
          description: describeError(error),
          type: "error",
        });
      }
    });
  };

  const updateNotifications = (update: Partial<NotificationPreferences>) => {
    updateSettings("notifications", (current) => ({
      ...current,
      notifications: { ...current.notifications, ...update },
    }));
  };

  const updateAdhan = (update: Partial<AdhanPreferences>) => {
    updateSettings("adhan", (current) => ({
      ...current,
      adhan: { ...current.adhan, ...update },
    }));
  };

  const handlePreviewAdhan = async () => {
    try {
      await previewAdhan(draftRef.current.adhan.volume);
      setAdhanPlaying(true);
      toast.add({
        id: "settings-adhan-preview",
        title: "Adhan preview started",
        type: "success",
      });
    } catch (error) {
      toast.add({
        id: "settings-adhan-preview",
        title: "Adhan preview could not start",
        description: describeError(error),
        type: "error",
      });
    }
  };

  const handleStopAdhan = async () => {
    try {
      await stopAdhan();
      setAdhanPlaying(false);
    } catch (error) {
      toast.add({
        id: "settings-adhan-preview",
        title: "Audio could not be stopped",
        description: describeError(error),
        type: "error",
      });
    }
  };

  const updateDesktop = (update: Partial<DesktopPreferences>) => {
    updateSettings("startup", (current) => ({
      ...current,
      desktop: { ...current.desktop, ...update },
    }));
  };

  useEffect(() => {
    let cancelled = false;

    getLaunchAtLogin()
      .then((enabled) => {
        if (!cancelled) {
          setLaunchAtLoginState(enabled);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          toast.add({
            id: "settings-startup-feedback",
            title: "Startup setting could not be loaded",
            description: describeError(error),
            type: "error",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Playback can end on its own or start from the scheduler, so ask the backend.
  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      getAdhanPlaying()
        .then((playing) => {
          if (!cancelled) {
            setAdhanPlaying(playing);
          }
        })
        .catch(() => {});
    };

    sync();
    const timer = window.setInterval(sync, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const handleLaunchAtLogin = async (next: boolean) => {
    if (launchAtLogin === null) {
      return;
    }

    setSavingStartup(true);

    try {
      setLaunchAtLoginState(await setLaunchAtLogin(next));
      toast.add({
        id: "settings-startup-feedback",
        title: "Startup preference saved",
        type: "success",
      });
    } catch (error) {
      toast.add({
        id: "settings-startup-feedback",
        title: "Startup preference could not be saved",
        description: describeError(error),
        type: "error",
      });
    } finally {
      setSavingStartup(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);

    try {
      await saveQueueRef.current;
      await reset();
      toast.add({
        id: "reset-feedback",
        title: "Settings reset",
        type: "success",
      });
    } catch (error) {
      toast.add({
        id: "reset-feedback",
        title: "Settings could not be reset",
        description: describeError(error),
        type: "error",
      });
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Change your location and prayer calculations here. Everything stays on
          this device.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-4" aria-hidden="true" />
            Location
          </CardTitle>
          <CardDescription>{draft.location.label}</CardDescription>
        </CardHeader>
        <CardContent>
          <LocationStep
            value={draft.location}
            onChange={(location: LocationSelection) =>
              updateSettings("location", (current) => ({
                ...current,
                location,
              }))
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Calculation
          </CardTitle>
          <CardDescription>
            Choose how prayer times are calculated and adjusted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CalculationFields
            idPrefix="settings-calculation"
            value={draft.calculation}
            onChange={(calculation) =>
              updateSettings("calculation", (current) => ({
                ...current,
                calculation,
              }))
            }
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>
            Choose when Nida can show local prayer reminders.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span
                id="notifications-enabled-label"
                className="text-sm font-medium"
              >
                Prayer notifications
              </span>
              <span className="text-xs text-muted-foreground">
                Notify when each prayer begins.
              </span>
            </div>
            <Switch
              id="notifications-enabled"
              checked={draft.notifications.enabled}
              onCheckedChange={(enabled) => updateNotifications({ enabled })}
              aria-labelledby="notifications-enabled-label"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span
                id="pre-reminder-enabled-label"
                className="text-sm font-medium"
              >
                Pre-reminder
              </span>
              <span className="text-xs text-muted-foreground">
                Also remind me before prayer time.
              </span>
            </div>
            <Switch
              id="pre-reminder-enabled"
              checked={draft.notifications.preReminderEnabled}
              onCheckedChange={(preReminderEnabled) =>
                updateNotifications({ preReminderEnabled })
              }
              disabled={!draft.notifications.enabled}
              aria-labelledby="pre-reminder-enabled-label"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="pre-reminder-minutes"
              className="text-sm font-medium"
            >
              Reminder time before prayer
            </label>
            <Select
              items={PRE_REMINDER_MINUTES.map((minutes) => ({
                value: String(minutes),
                label: `${minutes} minutes`,
              }))}
              value={String(draft.notifications.preReminderMinutes)}
              onValueChange={(next) => {
                const minutes = PRE_REMINDER_MINUTES.find(
                  (option) => String(option) === next,
                );
                if (minutes) {
                  updateNotifications({ preReminderMinutes: minutes });
                }
              }}
            >
              <SelectTrigger
                id="pre-reminder-minutes"
                className="w-full"
                disabled={
                  !draft.notifications.enabled ||
                  !draft.notifications.preReminderEnabled
                }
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
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Adhan audio</CardTitle>
          <CardDescription>
            Play a local recording at prayer time. Audio is independent of
            native notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span id="adhan-enabled-label" className="text-sm font-medium">
                Play Adhan
              </span>
              <span className="text-xs text-muted-foreground">
                Off by default. Turning this off stops scheduled playback.
              </span>
            </div>
            <Switch
              id="adhan-enabled"
              checked={draft.adhan.enabled}
              onCheckedChange={(enabled) => updateAdhan({ enabled })}
              aria-labelledby="adhan-enabled-label"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="adhan-volume" className="text-sm font-medium">
                Volume
              </label>
              <output htmlFor="adhan-volume" className="text-sm tabular-nums">
                {draft.adhan.volume}%
              </output>
            </div>
            <input
              id="adhan-volume"
              type="range"
              min="0"
              max="100"
              step="1"
              value={draft.adhan.volume}
              disabled={!draft.adhan.enabled}
              aria-valuetext={`${draft.adhan.volume}%`}
              onChange={(event) =>
                updateAdhan({ volume: Number(event.currentTarget.value) })
              }
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Preview plays only when requested. Use Nida’s tray menu to stop
              audio while the app is in the background.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!draft.adhan.enabled || adhanPlaying}
              onClick={handlePreviewAdhan}
            >
              Preview Adhan
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!draft.adhan.enabled || !adhanPlaying}
              onClick={handleStopAdhan}
            >
              Stop audio
            </Button>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium">Mute Adhan for</legend>
            {ADHAN_PRAYERS.map(({ id, label }) => {
              const muted = draft.adhan.mutedPrayers.includes(id);
              const labelId = `adhan-mute-${id}-label`;

              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-4"
                >
                  <span id={labelId} className="text-sm">
                    {label}
                  </span>
                  <Switch
                    id={`adhan-mute-${id}`}
                    checked={muted}
                    disabled={!draft.adhan.enabled}
                    onCheckedChange={(nextMuted) =>
                      updateAdhan({
                        mutedPrayers: nextMuted
                          ? [...draftRef.current.adhan.mutedPrayers, id]
                          : draftRef.current.adhan.mutedPrayers.filter(
                              (prayer) => prayer !== id,
                            ),
                      })
                    }
                    aria-labelledby={labelId}
                  />
                </div>
              );
            })}
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sun className="size-4" aria-hidden="true" />
            Appearance
          </CardTitle>
          <CardDescription>Follow the system or pick a theme.</CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Theme</legend>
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
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Power className="size-4" aria-hidden="true" />
            Startup
          </CardTitle>
          <CardDescription>
            Start Nida when you sign in to this computer.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span id="launch-at-login-label" className="text-sm font-medium">
                Launch at login
              </span>
              <span className="text-xs text-muted-foreground">
                Keeps prayer reminders running after you sign in.
              </span>
            </div>
            <Switch
              id="launch-at-login"
              checked={launchAtLogin ?? false}
              onCheckedChange={handleLaunchAtLogin}
              disabled={launchAtLogin === null || savingStartup}
              aria-labelledby="launch-at-login-label"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span id="start-hidden-label" className="text-sm font-medium">
                Start hidden in the system tray
              </span>
              <span className="text-xs text-muted-foreground">
                Hide the window when Nida starts at login.
              </span>
            </div>
            <Switch
              id="start-hidden"
              checked={draft.desktop.startHidden}
              onCheckedChange={(startHidden) => updateDesktop({ startHidden })}
              aria-labelledby="start-hidden-label"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="close-behavior" className="text-sm font-medium">
              When closing the window
            </label>
            <Select
              items={[
                { value: "minimizeToTray", label: "Minimize to tray" },
                { value: "quitApplication", label: "Quit Application" },
              ]}
              value={draft.desktop.closeBehavior}
              onValueChange={(next) => {
                if (next === "minimizeToTray" || next === "quitApplication") {
                  updateDesktop({
                    closeBehavior: next,
                  });
                }
              }}
            >
              <SelectTrigger id="close-behavior" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="minimizeToTray">Minimize to tray</SelectItem>
                <SelectItem value="quitApplication">
                  Quit Application
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Privacy and data
          </CardTitle>
          <CardDescription>
            No accounts, analytics, telemetry, or location uploads.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Nida calculates prayer times on this device and stores your choices
            in a local settings file. Nothing is sent anywhere.
          </p>
        </CardContent>
        <CardFooter className="justify-end">
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive" />}>
              <RotateCcw aria-hidden="true" />
              Reset Nida
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset Nida?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes your saved location, calculation, notification,
                  Adhan, and tray preferences. You will return to onboarding.
                  Launch at login will turn on again when setup completes.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={resetting}
                  onClick={handleReset}
                >
                  {resetting ? "Resetting…" : "Reset"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
    </div>
  );
}
