import { ArrowUp } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { KaabaIcon } from "@/components/kaaba-icon";
import { cardinalDirection, normalizeDegrees } from "@/lib/ipc/qibla";

export function QiblaReading({ bearingDegrees }: { bearingDegrees: number }) {
  const messages = useMessages();
  const bearing = normalizeDegrees(bearingDegrees);
  const rounded = Math.round(bearing) % 360;
  const cardinal = messages.qibla.cardinals[cardinalDirection(bearing)];

  return (
    <div className="flex items-center gap-5">
      <div
        role="img"
        aria-label={messages.qibla.degreesFromNorth(rounded)}
        className="relative size-32 shrink-0 rounded-full border border-border/70 bg-secondary/30"
      >
        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] leading-none font-medium tracking-wide text-muted-foreground">
          {messages.qibla.cardinals.n}
        </span>
        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${bearing}deg)` }}
          aria-hidden="true"
        >
          <KaabaIcon
            className="absolute top-3.5 left-1/2 size-5 text-primary"
            style={{ transform: `translateX(-50%) rotate(${-bearing}deg)` }}
          />
          <ArrowUp className="absolute top-10 left-1/2 size-10 -translate-x-1/2 text-primary" />
        </div>
      </div>

      <div>
        <p className="text-3xl font-semibold tabular-nums">{rounded}°</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.qibla.fromTrueNorth(cardinal)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {messages.qibla.compassHint}
        </p>
      </div>
    </div>
  );
}
