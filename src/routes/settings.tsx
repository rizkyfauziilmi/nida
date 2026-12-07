import {
  Compass,
  MapPin,
  Monitor,
  Moon,
  Power,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { useTheme } from "@/components/theme-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import {
  adjustmentSummary,
  highLatitudeLabel,
  madhabLabel,
  methodLabel,
  roundingLabel,
} from "@/lib/calculation";
import { getLaunchAtLogin, setLaunchAtLogin } from "@/lib/desktop";
import { describeError } from "@/lib/errors";
import { coordinatesLabel } from "@/lib/onboarding";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function SettingsRoute() {
  const { settings, reconfigure, reset } = useSettings();
  const { theme, setTheme } = useTheme();
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [launchAtLogin, setLaunchAtLoginState] = useState<boolean | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [savingStartup, setSavingStartup] = useState(false);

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
          setStartupError(describeError(error));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLaunchAtLogin = async () => {
    if (launchAtLogin === null) {
      return;
    }

    setSavingStartup(true);
    setStartupError(null);

    try {
      setLaunchAtLoginState(await setLaunchAtLogin(!launchAtLogin));
    } catch (error) {
      setStartupError(describeError(error));
    } finally {
      setSavingStartup(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);

    try {
      await reset();
    } catch (error) {
      setResetError(describeError(error));
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything stays on this device.
        </p>
      </header>

      {resetError && (
        <Alert variant="destructive">
          <ShieldCheck aria-hidden="true" />
          <AlertTitle>Settings could not be reset</AlertTitle>
          <AlertDescription>{resetError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-4" aria-hidden="true" />
            Location
          </CardTitle>
          <CardDescription>{settings.location.label}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y divide-border/60">
            <Detail
              label="Coordinates"
              value={coordinatesLabel(settings.location)}
            />
            <Detail label="Timezone" value={settings.location.timezone} />
          </dl>
        </CardContent>
        <CardFooter className="justify-end">
          <Button variant="outline" onClick={reconfigure}>
            <Compass aria-hidden="true" />
            Change setup
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Calculation
          </CardTitle>
          <CardDescription>
            These choices were saved during onboarding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y divide-border/60">
            <Detail
              label="Method"
              value={methodLabel(settings.calculation.method)}
            />
            <Detail
              label="Asr"
              value={madhabLabel(settings.calculation.madhab)}
            />
            <Detail
              label="High latitude"
              value={highLatitudeLabel(settings.calculation.highLatitudeRule)}
            />
            <Detail
              label="Rounding"
              value={roundingLabel(settings.calculation.rounding)}
            />
            <Detail
              label="Adjustments"
              value={adjustmentSummary(settings.calculation.adjustmentsMinutes)}
            />
          </dl>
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
                Starts hidden in the tray. Turn it off to stop starting with the
                system.
              </span>
            </div>
            <Button
              type="button"
              role="switch"
              size="sm"
              variant={launchAtLogin ? "default" : "outline"}
              aria-checked={launchAtLogin ?? false}
              aria-labelledby="launch-at-login-label"
              disabled={launchAtLogin === null || savingStartup}
              onClick={handleLaunchAtLogin}
            >
              {launchAtLogin === null
                ? "Checking…"
                : launchAtLogin
                  ? "On"
                  : "Off"}
            </Button>
          </div>
          {startupError && (
            <p className="text-xs text-destructive">{startupError}</p>
          )}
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
          <Separator />
          <p className="text-xs text-muted-foreground">
            City search uses a bundled subset of GeoNames, licensed under CC BY
            4.0.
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
                  This removes your saved location and calculation choices from
                  this device. You will return to onboarding.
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

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{value}</dd>
    </div>
  );
}
