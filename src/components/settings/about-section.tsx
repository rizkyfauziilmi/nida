import {
  Bug,
  ExternalLink,
  FileText,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { getVersion } from "@tauri-apps/api/app";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ReportBugDialog } from "@/components/settings/report-issue-dialog";
import { SettingsSection } from "@/components/settings/settings-section";
import { Alert, AlertDescription } from "@/components/ui/alert";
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

export function AboutSection({
  onReset,
  resetting,
  onRequestFeature,
}: {
  onReset: () => void;
  resetting: boolean;
  onRequestFeature: () => void;
}) {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getVersion().then((appVersion) => {
      if (active) setVersion(appVersion);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <SettingsSection
      title="About"
      description="Nida is a calm, offline prayer reminder for this computer."
    >
      <div className="flex items-start gap-3 px-5 py-4">
        <FileText
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">App version</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {version ?? "Loading…"}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 px-5 py-4">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">Private by default</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Nida calculates prayer times on this device and stores your choices
            in a local settings file. There are no accounts, analytics,
            telemetry, or location uploads.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 px-5 py-4">
        <FileText
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">
            Nida is under the PolyForm Noncommercial License 1.0.0
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Required Notice: Copyright 2026 Nida contributors. You may use,
            modify, and share Nida for any noncommercial purpose. Commercial use
            needs a separate license.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-sm font-medium">Credits and licenses</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Third-party software and bundled data used by Nida.
          </p>
        </div>
        <Link
          to="/credits"
          className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          View credits
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Help improve Nida</p>
          <Alert className="mt-2 max-w-md">
            <Bug aria-hidden="true" />
            <AlertDescription>
              Bug reports include diagnostics after you confirm. Coordinates,
              labels, and timezone are masked before GitHub opens.
            </AlertDescription>
          </Alert>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReportBugDialog variant="outline" />
          <Button type="button" size="sm" onClick={onRequestFeature}>
            <Lightbulb aria-hidden="true" />
            Request a feature
            <ExternalLink aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-sm font-medium">Reset Nida</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Removes saved settings and returns to onboarding.
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger
            render={<Button variant="destructive" size="sm" />}
          >
            <RotateCcw aria-hidden="true" />
            Reset Nida
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset Nida?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes your saved location, calculation, notification,
                Adhan, and tray preferences. You will return to onboarding.
                Launch at login will turn on again when setup completes. Local
                logs remain until you clear them in Settings → Logs.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={resetting}
                onClick={onReset}
              >
                {resetting ? "Resetting…" : "Reset"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </SettingsSection>
  );
}
