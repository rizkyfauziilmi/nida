import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardFooter } from "@/components/ui/card";

export function OnboardingFooter({
  stepIndex,
  isReview,
  submitting,
  canContinue,
  canSubmit,
  onBack,
  onNext,
  onSubmit,
}: {
  stepIndex: number;
  isReview: boolean;
  submitting: boolean;
  canContinue: boolean;
  canSubmit: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}) {
  return (
    <CardFooter className="justify-between gap-3 border-t border-border/60 bg-transparent">
      <div>
        {stepIndex > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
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
          onClick={onSubmit}
          disabled={submitting || !canSubmit}
        >
          {submitting ? "Saving…" : "Start Nida"}
          {!submitting && <ArrowRight aria-hidden="true" />}
        </Button>
      ) : (
        <Button type="button" onClick={onNext} disabled={!canContinue}>
          Continue
          <ArrowRight aria-hidden="true" />
        </Button>
      )}
    </CardFooter>
  );
}
