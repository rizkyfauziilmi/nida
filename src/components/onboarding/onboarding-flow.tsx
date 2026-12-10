import { useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { CalculationStep } from "@/components/onboarding/calculation-step";
import { LocationStep } from "@/components/onboarding/location-step";
import { OnboardingFooter } from "@/components/onboarding/onboarding-footer";
import { ReviewStep } from "@/components/onboarding/review-step";
import {
  ONBOARDING_STEPS,
  SetupStepper,
} from "@/components/onboarding/setup-stepper";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { draftToSettings, type OnboardingDraft } from "@/lib/domain/onboarding";
import { describeError } from "@/lib/errors";
import type { AppSettings } from "@/lib/ipc/settings";

export function OnboardingFlow({
  initial,
  onSubmit,
}: {
  initial: OnboardingDraft;
  onSubmit: (settings: AppSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState<OnboardingDraft>(initial);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const step = ONBOARDING_STEPS[stepIndex];
  const isReview = step.id === "review";
  const canContinue =
    step.id === "location"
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
        title: "Setup complete",
        type: "success",
      });
    } catch (submitError) {
      toast.add({
        id: "onboarding-feedback",
        title: "Setup could not be saved",
        description: describeError(submitError),
        type: "error",
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-svh items-start justify-center bg-background px-4 py-10 sm:items-center">
      <Card className="w-full max-w-2xl shadow-sm">
        <CardHeader className="gap-5">
          <div className="flex items-center gap-2">
            <BrandMark />
            <div>
              <p className="text-sm font-semibold tracking-tight">Nida</p>
              <p className="text-xs text-muted-foreground">Prayer, quietly.</p>
            </div>
          </div>

          <div>
            <h1 className="font-heading text-2xl leading-snug font-medium">
              Welcome to Nida
            </h1>
            <CardDescription className="mt-1">
              Prayer times and reminders, made for your desktop. Three short
              steps to get started.
            </CardDescription>
          </div>

          <SetupStepper stepIndex={stepIndex} />
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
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
