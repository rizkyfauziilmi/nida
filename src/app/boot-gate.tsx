import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { BootBrand, BootScreen, RecoveryScreen } from "@/app/boot-screens";
import { LanguageProvider, useMessages } from "@/app/language-context";
import { AppRouter } from "@/app/router";
import { SettingsProvider } from "@/app/settings-context";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { useTheme } from "@/components/theme-provider";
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
import type { Language } from "@/lib/i18n";
import { detectLanguage } from "@/lib/i18n";
import { setLaunchAtLogin } from "@/lib/ipc/desktop";
import type { AppSettings } from "@/lib/ipc/settings";
import { notifyWarning } from "@/lib/notify";
import { queryKeys } from "@/lib/query/keys";

export function BootGate() {
  const settingsQuery = useSettingsQuery();
  const [onboardingLanguage, setOnboardingLanguage] = useState(detectLanguage);
  const language = settingsQuery.data?.language ?? onboardingLanguage;

  return (
    <LanguageProvider language={language}>
      <BootGateContent onLanguageChange={setOnboardingLanguage} />
    </LanguageProvider>
  );
}

function BootGateContent({
  onLanguageChange,
}: {
  onLanguageChange: (language: Language) => void;
}) {
  const messages = useMessages();
  const queryClient = useQueryClient();
  const settingsQuery = useSettingsQuery();
  const saveSettings = useSaveSettings();
  const resetSettings = useResetSettings();
  const { theme } = useTheme();

  const persistSettings = async (settings: AppSettings) => {
    const firstRun = settingsQuery.data == null;
    const saved = await saveSettings.mutateAsync(settings);

    if (firstRun) {
      // A refused launch at login set must not block setup.
      try {
        await setLaunchAtLogin(true);
      } catch {
        notifyWarning(messages.onboarding.launchAtLoginOff, {
          description: messages.onboarding.launchAtLoginOffBody,
        });
      }
    }

    queryClient.setQueryData(queryKeys.settings, saved);
    return saved;
  };

  const reset = async () => {
    await resetSettings.mutateAsync();
  };

  const enableAdhan = async () => {
    const current = queryClient.getQueryData<AppSettings>(queryKeys.settings);
    if (!current) {
      throw new Error(messages.errors.generic);
    }
    const saved = await saveSettings.mutateAsync({
      ...current,
      adhan: { ...current.adhan, enabled: true },
    });
    queryClient.setQueryData(queryKeys.settings, saved);
  };

  if (settingsQuery.isPending) {
    return (
      <BootScreen>
        <Spinner />
        {messages.boot.opening}
      </BootScreen>
    );
  }

  if (settingsQuery.isError) {
    const code = errorCode(settingsQuery.error);

    if (code === "corrupt" || code === "unsupported_version") {
      return (
        <RecoveryScreen
          message={describeError(settingsQuery.error, messages.errors.generic)}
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
              {messages.boot.startFailed}
            </h1>
            <CardDescription>
              {describeError(settingsQuery.error, messages.errors.generic)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => void settingsQuery.refetch()}>
              <RefreshCw aria-hidden="true" />
              {messages.common.tryAgain}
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
        initial={freshDraft(theme)}
        onLanguageChange={onLanguageChange}
        onEnableAdhan={enableAdhan}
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
