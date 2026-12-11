import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { freshDraft, type OnboardingDraft } from "@/lib/domain/onboarding";
import { describeError, errorCode } from "@/lib/errors";
import { setLaunchAtLogin } from "@/lib/ipc/desktop";
import { notifyWarning } from "@/lib/notify";
import {
  type AppSettings,
  getSettings,
  resetSettings,
  saveSettings,
} from "@/lib/ipc/settings";

type BootState =
  | { status: "loading" }
  | { status: "onboarding"; initial: OnboardingDraft }
  | { status: "ready"; settings: AppSettings }
  | { status: "recovery"; message: string }
  | { status: "error"; message: string };

export function BootGate() {
  const [state, setState] = useState<BootState>({ status: "loading" });
  const requestRef = useRef(0);

  const load = useCallback(() => {
    const requestId = ++requestRef.current;
    setState({ status: "loading" });

    getSettings()
      .then((settings) => {
        if (requestRef.current !== requestId) {
          return;
        }

        setState(
          settings
            ? { status: "ready", settings }
            : { status: "onboarding", initial: freshDraft() },
        );
      })
      .catch((error: unknown) => {
        if (requestRef.current !== requestId) {
          return;
        }

        const code = errorCode(error);

        if (code === "corrupt" || code === "unsupported_version") {
          setState({ status: "recovery", message: describeError(error) });
          return;
        }

        setState({ status: "error", message: describeError(error) });
      });
  }, []);

  useEffect(() => {
    load();

    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const persistSettings = async (settings: AppSettings) => {
    const saved = await saveSettings(settings);
    if (state.status === "onboarding") {
      // A refused lauch at login set must not block setup
      try {
        await setLaunchAtLogin(true);
      } catch {
        notifyWarning("Launch at login is off", {
          description:
            "Nida could not add itself to your startup apps. You can turn it on later in Settings.",
        });
      }
    }
    setState({ status: "ready", settings: saved });
    return saved;
  };

  if (state.status === "loading") {
    return (
      <BootScreen>
        <Spinner />
        Opening Nida…
      </BootScreen>
    );
  }

  if (state.status === "error") {
    return (
      <BootScreen>
        <Card className="w-full max-w-md">
          <CardHeader>
            <BootBrand />
            <h1 className="font-heading text-base leading-snug font-medium">
              Nida could not start
            </h1>
            <CardDescription>{state.message}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={load}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </CardContent>
        </Card>
      </BootScreen>
    );
  }

  if (state.status === "recovery") {
    return (
      <RecoveryScreen
        message={state.message}
        onReset={async () => {
          await resetSettings();
          setState({ status: "onboarding", initial: freshDraft() });
        }}
      />
    );
  }

  if (state.status === "onboarding") {
    return (
      <OnboardingFlow
        initial={state.initial}
        onSubmit={async (settings) => {
          await persistSettings(settings);
        }}
      />
    );
  }

  return (
    <SettingsProvider
      value={{
        settings: state.settings,
        save: persistSettings,
        reset: async () => {
          await resetSettings();
          setState({ status: "onboarding", initial: freshDraft() });
        },
      }}
    >
      <AppRouter />
    </SettingsProvider>
  );
}
