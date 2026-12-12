import { MapPin, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useMessages } from "@/app/language-context";
import {
  adjustmentSummary,
  highLatitudeLabel,
  madhabLabel,
  methodLabel,
  polarEstimationLabel,
  roundingLabel,
} from "@/lib/domain/calculation";
import {
  coordinatesLabel,
  type OnboardingDraft,
} from "@/lib/domain/onboarding";

export function ReviewStep({ draft }: { draft: OnboardingDraft }) {
  const messages = useMessages();
  const { location, calculation } = draft;

  if (!location) {
    return (
      <p className="text-sm text-muted-foreground">
        {messages.onboarding.chooseLocationFirst}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          {messages.onboarding.reviewTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.onboarding.reviewBody}
        </p>
      </div>

      <section
        aria-labelledby="review-location"
        className="overflow-hidden rounded-xl border border-border/70"
      >
        <header className="flex items-center gap-2 border-b border-border/60 bg-secondary/30 px-4 py-3">
          <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 id="review-location" className="text-sm font-medium">
            {messages.onboarding.locationSection}
          </h3>
        </header>
        <dl className="divide-y divide-border/60 px-4">
          <Detail label={messages.onboarding.place} value={location.label} />
          <Detail
            label={messages.onboarding.coordinates}
            value={coordinatesLabel(location)}
          />
          <Detail
            label={messages.onboarding.timezone}
            value={location.timezone}
          />
        </dl>
      </section>

      <section
        aria-labelledby="review-calculation"
        className="overflow-hidden rounded-xl border border-border/70"
      >
        <header className="flex items-center gap-2 border-b border-border/60 bg-secondary/30 px-4 py-3">
          <SlidersHorizontal
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <h3 id="review-calculation" className="text-sm font-medium">
            {messages.onboarding.calculationSection}
          </h3>
        </header>
        <dl className="divide-y divide-border/60 px-4">
          <Detail
            label={messages.onboarding.method}
            value={methodLabel(calculation.method, messages)}
          />
          <Detail
            label={messages.onboarding.asr}
            value={madhabLabel(calculation.madhab, messages)}
          />
          <Detail
            label={messages.onboarding.highLatitude}
            value={highLatitudeLabel(calculation.highLatitudeRule, messages)}
          />
          <Detail
            label={messages.onboarding.polarDayNight}
            value={polarEstimationLabel(calculation.polarEstimation, messages)}
          />
          {calculation.customAngles && (
            <Detail
              label={messages.onboarding.customAngles}
              value={messages.onboarding.customAnglesValue(
                calculation.customAngles.fajr,
                calculation.customAngles.isha,
              )}
            />
          )}
          <Detail
            label={messages.onboarding.rounding}
            value={roundingLabel(calculation.rounding, messages)}
          />
          <Detail
            label={messages.onboarding.adjustments}
            value={adjustmentSummary(calculation.adjustmentsMinutes, messages)}
          />
        </dl>
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-secondary/40 p-4">
        <ShieldCheck
          className="mt-0.5 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">
            {messages.onboarding.privateTitle}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {messages.onboarding.privateBody}
          </p>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{value}</dd>
    </div>
  );
}
