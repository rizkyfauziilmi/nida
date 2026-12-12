import { useState } from "react";
import { useMessages } from "@/app/language-context";
import { BrandMark } from "@/components/brand-mark";
import { CalculationStep } from "@/components/onboarding/calculation-step";
import { LocationStep } from "@/components/onboarding/location-step";
import { OnboardingFooter } from "@/components/onboarding/onboarding-footer";
import { PreferencesStep } from "@/components/onboarding/preferences-step";
import { ReviewStep } from "@/components/onboarding/review-step";
import {
  ONBOARDING_STEPS,
  SetupStepper,
} from "@/components/onboarding/setup-stepper";
import type { Theme } from "@/components/theme-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { draftToSettings, type OnboardingDraft } from "@/lib/domain/onboarding";
import { describeError } from "@/lib/errors";
import type { Language } from "@/lib/i18n";
import type { AppSettings } from "@/lib/ipc/settings";

export function OnboardingFlow({
  initial,
  onSubmit,
  onEnableAdhan = async () => {},
  onLanguageChange = () => {},
}: {
  initial: OnboardingDraft;
  onSubmit: (settings: AppSettings) => Promise<void>;
  onEnableAdhan?: () => Promise<void>;
  onLanguageChange?: (language: Language) => void;
}) {
  const messages = useMessages();
  const [draft, setDraft] = useState<OnboardingDraft>(initial);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const step = ONBOARDING_STEPS[stepIndex];
  const isReview = step.id === "review";
  const canContinue =
    step.id === "preferences"
      ? true
      : step.id === "location"
        ? draft.location !== null
        : step.id === "calculation"
          ? draft.calculation.method !== "other" ||
            draft.calculation.customAngles !== null
          : true;

  const goTo = (nextIndex: number) => {
    setStepIndex(nextIndex);
  };

  const handleSubmit = async () => {
    const settings = draftToSettings(draft);

    if (!settings) {
      goTo(0);
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit(settings);
      toast.add({
        id: "onboarding-feedback",
        title: messages.onboarding.enableAdhanTitle,
        description: messages.onboarding.enableAdhanDescription,
        type: "info",
        priority: "high",
        timeout: 10_000,
        actionProps: {
          children: messages.onboarding.enableAdhanAction,
          onClick: () => {
            toast.close("onboarding-feedback");
            void onEnableAdhan().catch((error: unknown) => {
              toast.add({
                id: "onboarding-adhan-error",
                title: messages.onboarding.enableAdhanFailed,
                description: describeError(error, messages.errors.generic),
                type: "error",
              });
            });
          },
        },
      });
    } catch (submitError) {
      toast.add({
        id: "onboarding-feedback",
        title: messages.onboarding.setupFailed,
        description: describeError(submitError, messages.errors.generic),
        type: "error",
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-svh items-start justify-center bg-background px-4 py-10 sm:items-center">
      <Card className="w-full max-w-2xl shadow-sm">
        <CardHeader className="gap-6 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div>
              <p className="text-sm leading-none font-semibold tracking-tight">
                {messages.brand.name}
              </p>
              <p className="mt-1.5 text-[0.625rem] leading-none tracking-[0.14em] text-muted-foreground uppercase">
                {messages.brand.tagline}
              </p>
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {messages.onboarding.welcomeTitle}
            </h1>
            <CardDescription className="mt-1.5">
              {messages.onboarding.welcomeBody}
            </CardDescription>
          </div>

          <SetupStepper stepIndex={stepIndex} />
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          {step.id === "preferences" && (
            <PreferencesStep
              language={draft.language}
              theme={draft.theme}
              onLanguageChange={(language) => {
                setDraft((current) => ({ ...current, language }));
                onLanguageChange(language);
              }}
              onThemeChange={(theme: Theme) =>
                setDraft((current) => ({ ...current, theme }))
              }
            />
          )}

          {step.id === "location" && (
            <LocationStep
              value={draft.location}
              onChange={(location) =>
                setDraft((current) => ({ ...current, location }))
              }
            />
          )}

          {step.id === "calculation" && (
            <CalculationStep
              value={draft.calculation}
              onChange={(calculation) =>
                setDraft((current) => ({ ...current, calculation }))
              }
            />
          )}

          {step.id === "review" && <ReviewStep draft={draft} />}
        </CardContent>

        <OnboardingFooter
          stepIndex={stepIndex}
          isReview={isReview}
          submitting={submitting}
          canContinue={canContinue}
          canSubmit={draft.location !== null}
          onBack={() => goTo(stepIndex - 1)}
          onNext={() => goTo(stepIndex + 1)}
          onSubmit={handleSubmit}
        />
      </Card>
    </div>
  );
}
