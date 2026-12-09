import { ArrowLeft, ArrowRight, Check, MoonStar } from "lucide-react";
import { useState } from "react";
import { CalculationStep } from "@/components/onboarding/calculation-step";
import { LocationStep } from "@/components/onboarding/location-step";
import { ReviewStep } from "@/components/onboarding/review-step";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { draftToSettings, type OnboardingDraft } from "@/lib/domain/onboarding";
import { describeError } from "@/lib/errors";
import type { AppSettings } from "@/lib/ipc/settings";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "location", title: "Location" },
  { id: "calculation", title: "Calculation" },
  { id: "review", title: "Review" },
] as const;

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

  const step = STEPS[stepIndex];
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
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground">
              <MoonStar className="size-4" aria-hidden="true" />
            </span>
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
              A calm, offline prayer companion. Three short steps to get
              started.
            </CardDescription>
          </div>

          <ol aria-label="Setup steps" className="grid grid-cols-3 gap-2">
            {STEPS.map((item, index) => {
              const complete = index < stepIndex;
              const current = index === stepIndex;

              return (
                <li
                  key={item.id}
                  aria-current={current ? "step" : undefined}
                  className="flex items-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                      complete &&
                        "border-transparent bg-primary text-primary-foreground",
                      current && "border-foreground text-foreground",
                      !complete &&
                        !current &&
                        "border-border text-muted-foreground",
                    )}
                  >
                    {complete ? <Check className="size-3.5" /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      "truncate text-xs",
                      current
                        ? "font-medium text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.title}
                  </span>
                </li>
              );
            })}
          </ol>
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

        <CardFooter className="justify-between gap-3 border-t border-border/60 bg-transparent">
          <div>
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => goTo(stepIndex - 1)}
                disabled={submitting}
              >
                <ArrowLeft aria-hidden="true" />
                Back
              </Button>
            ) : null}
          </div>

          {isReview ? (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || draft.location === null}
            >
              {submitting ? "Saving…" : "Start Nida"}
              {!submitting && <ArrowRight aria-hidden="true" />}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => goTo(stepIndex + 1)}
              disabled={!canContinue}
            >
              Continue
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
