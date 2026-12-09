import { MapPin, ShieldCheck, SlidersHorizontal } from "lucide-react";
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
  const { location, calculation } = draft;

  if (!location) {
    return (
      <p className="text-sm text-muted-foreground">
        Choose a location before continuing.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Review your setup
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Nida will calculate prayer times on this device with these choices.
          You can change them later in Settings.
        </p>
      </div>

      <section
        aria-labelledby="review-location"
        className="rounded-lg border border-border/70"
      >
        <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
          <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 id="review-location" className="text-sm font-medium">
            Location
          </h3>
        </header>
        <dl className="divide-y divide-border/60 px-4">
          <Detail label="Place" value={location.label} />
          <Detail label="Coordinates" value={coordinatesLabel(location)} />
          <Detail label="Timezone" value={location.timezone} />
        </dl>
      </section>

      <section
        aria-labelledby="review-calculation"
        className="rounded-lg border border-border/70"
      >
        <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
          <SlidersHorizontal
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <h3 id="review-calculation" className="text-sm font-medium">
            Calculation
          </h3>
        </header>
        <dl className="divide-y divide-border/60 px-4">
          <Detail label="Method" value={methodLabel(calculation.method)} />
          <Detail label="Asr" value={madhabLabel(calculation.madhab)} />
          <Detail
            label="High latitude"
            value={highLatitudeLabel(calculation.highLatitudeRule)}
          />
          <Detail
            label="Polar day/night"
            value={polarEstimationLabel(calculation.polarEstimation)}
          />
          {calculation.customAngles && (
            <Detail
              label="Custom angles"
              value={`Fajr ${calculation.customAngles.fajr}°, Isha ${calculation.customAngles.isha}°`}
            />
          )}
          <Detail
            label="Rounding"
            value={roundingLabel(calculation.rounding)}
          />
          <Detail
            label="Adjustments"
            value={adjustmentSummary(calculation.adjustmentsMinutes)}
          />
        </dl>
      </section>

      <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-4">
        <ShieldCheck
          className="mt-0.5 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium">Private by default</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            No account, analytics, or location uploads. Your city and
            calculation choices stay in a local settings file.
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
