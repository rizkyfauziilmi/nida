import { AlertTriangle, MoonStar, RefreshCw, ShieldAlert } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { describeError, errorCode } from "@/lib/errors";
import {
  draftFromSettings,
  freshDraft,
  type OnboardingDraft,
} from "@/lib/onboarding";
import {
  type AppSettings,
  getSettings,
  resetSettings,
  saveSettings,
} from "@/lib/settings";
import { OnboardingFlow } from "@/onboarding/onboarding-flow";
import { AppRouter } from "./router";
import { SettingsProvider } from "./settings-context";

type BootState =
  | { status: "loading" }
  | {
      status: "onboarding";
      initial: OnboardingDraft;
      /** Settings to restore if the user cancels a reconfigure. */
      original: AppSettings | null;
    }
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
            : {
                status: "onboarding",
                initial: freshDraft(),
                original: null,
              },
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

  const startOnboarding = (
    initial: OnboardingDraft,
    original: AppSettings | null,
  ) => {
    setState({ status: "onboarding", initial, original });
  };

  const handleSave = async (settings: AppSettings) => {
    const saved = await saveSettings(settings);
    setState({ status: "ready", settings: saved });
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
          startOnboarding(freshDraft(), null);
        }}
      />
    );
  }

  if (state.status === "onboarding") {
    const original = state.original;

    return (
      <OnboardingFlow
        initial={state.initial}
        onSubmit={handleSave}
        onCancel={
          original
            ? () => setState({ status: "ready", settings: original })
            : undefined
        }
      />
    );
  }

  return (
    <SettingsProvider
      value={{
        settings: state.settings,
        reconfigure: () =>
          startOnboarding(draftFromSettings(state.settings), state.settings),
        reset: async () => {
          await resetSettings();
          startOnboarding(freshDraft(), null);
        },
      }}
    >
      <AppRouter />
    </SettingsProvider>
  );
}

function BootScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function BootBrand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground">
        <MoonStar className="size-4" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight text-foreground">
        Nida
      </span>
    </div>
  );
}

function RecoveryScreen({
  message,
  onReset,
}: {
  message: string;
  onReset: () => Promise<void>;
}) {
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async () => {
    setResetting(true);
    setError(null);

    try {
      await onReset();
    } catch (resetError) {
      setError(describeError(resetError));
      setResetting(false);
    }
  };

  return (
    <BootScreen>
      <Card className="w-full max-w-md">
        <CardHeader>
          <BootBrand />
          <h1 className="flex items-center gap-2 font-heading text-base leading-snug font-medium">
            <ShieldAlert className="size-5" aria-hidden="true" />
            Settings need attention
          </h1>
          <CardDescription>
            Nida found a settings file it cannot read, probably because it was
            edited by hand or written by a newer version. Resetting removes only
            your saved location and calculation choices.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Alert>
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>What happened</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </Alert>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button onClick={handleReset} disabled={resetting}>
            {resetting ? "Resetting…" : "Reset settings and continue"}
          </Button>
        </CardContent>
      </Card>
    </BootScreen>
  );
}
