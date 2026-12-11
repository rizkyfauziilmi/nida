import { getVersion } from "@tauri-apps/api/app";
import {
  Bug,
  ExternalLink,
  FileText,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useMessages } from "@/app/language-context";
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
  const messages = useMessages();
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
      title={messages.settings.about.title}
      description={messages.settings.about.description}
    >
      <div className="flex items-start gap-3 px-5 py-4">
        <FileText
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">
            {messages.settings.about.version}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {version ?? messages.common.loading}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 px-5 py-4">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">
            {messages.settings.about.privateTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.settings.about.privateBody}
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
            {messages.settings.about.licenseTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.settings.about.licenseBody}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-sm font-medium">
            {messages.settings.about.creditsTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {messages.settings.about.creditsBody}
          </p>
        </div>
        <Link
          to="/credits"
          className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {messages.settings.about.creditsLink}
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">
            {messages.settings.about.improveTitle}
          </p>
          <Alert className="mt-2 max-w-md">
            <Bug aria-hidden="true" />
            <AlertDescription>
              {messages.settings.about.improveBody}
            </AlertDescription>
          </Alert>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReportBugDialog variant="outline" />
          <Button type="button" size="sm" onClick={onRequestFeature}>
            <Lightbulb aria-hidden="true" />
            {messages.settings.about.requestFeature}
            <ExternalLink aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-sm font-medium">
            {messages.settings.about.resetTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {messages.settings.about.resetBody}
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger
            render={<Button variant="destructive" size="sm" />}
          >
            <RotateCcw aria-hidden="true" />
            {messages.settings.about.reset}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {messages.settings.about.resetDialogTitle}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {messages.settings.about.resetDialogBody}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={resetting}
                onClick={onReset}
              >
                {resetting
                  ? messages.boot.resetting
                  : messages.settings.about.resetAction}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </SettingsSection>
  );
}
