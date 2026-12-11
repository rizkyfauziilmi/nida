import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { BootBrand, BootScreen, RecoveryScreen } from "@/app/boot-screens";
import { AppRouter } from "@/app/router";
import { SettingsProvider } from "@/app/settings-context";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  useResetSettings,
  useSaveSettings,
  useSettingsQuery,
} from "@/hooks/queries/settings";
import { freshDraft } from "@/lib/domain/onboarding";
import { describeError, errorCode } from "@/lib/errors";
import { setLaunchAtLogin } from "@/lib/ipc/desktop";
import type { AppSettings } from "@/lib/ipc/settings";
import { notifyWarning } from "@/lib/notify";
import { queryKeys } from "@/lib/query/keys";

export function BootGate() {
  const queryClient = useQueryClient();
  const settingsQuery = useSettingsQuery();
  const saveSettings = useSaveSettings();
  const resetSettings = useResetSettings();

  const persistSettings = async (settings: AppSettings) => {
    const firstRun = settingsQuery.data == null;
    const saved = await saveSettings.mutateAsync(settings);

    if (firstRun) {
      // A refused launch at login set must not block setup.
      try {
        await setLaunchAtLogin(true);
      } catch {
        notifyWarning("Launch at login is off", {
          description:
            "Nida could not add itself to your startup apps. You can turn it on later in Settings.",
        });
      }
    }

    queryClient.setQueryData(queryKeys.settings, saved);
    return saved;
  };

  const reset = async () => {
    await resetSettings.mutateAsync();
  };

  if (settingsQuery.isPending) {
    return (
      <BootScreen>
        <Spinner />
        Opening Nida…
      </BootScreen>
    );
  }

  if (settingsQuery.isError) {
    const code = errorCode(settingsQuery.error);

    if (code === "corrupt" || code === "unsupported_version") {
      return (
        <RecoveryScreen
          message={describeError(settingsQuery.error)}
          onReset={reset}
        />
      );
    }

    return (
      <BootScreen>
        <Card className="w-full max-w-md">
          <CardHeader>
            <BootBrand />
            <h1 className="font-heading text-base leading-snug font-medium">
              Nida could not start
            </h1>
            <CardDescription>
              {describeError(settingsQuery.error)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => void settingsQuery.refetch()}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </CardContent>
        </Card>
      </BootScreen>
    );
  }

  const settings = settingsQuery.data;

  if (settings == null) {
    return (
      <OnboardingFlow
        initial={freshDraft()}
        onSubmit={async (next) => {
          await persistSettings(next);
        }}
      />
    );
  }

  return (
    <SettingsProvider
      value={{
        settings,
        save: persistSettings,
        reset,
      }}
    >
      <AppRouter />
    </SettingsProvider>
  );
}
