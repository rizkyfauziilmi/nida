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
    <div className="flex flex-col items-center gap-4 text-center">
      <div
        role="img"
        aria-label={messages.qibla.degreesFromNorth(rounded)}
        className="relative size-40 shrink-0 rounded-full border border-border/70 bg-secondary/20"
      >
        <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[0.625rem] leading-none font-medium tracking-wider text-muted-foreground">
          {messages.qibla.cardinals.n}
        </span>
        <span className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[0.625rem] leading-none font-medium text-muted-foreground/70">
          {messages.qibla.cardinals.e}
        </span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[0.625rem] leading-none font-medium text-muted-foreground/70">
          {messages.qibla.cardinals.s}
        </span>
        <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-[0.625rem] leading-none font-medium text-muted-foreground/70">
          {messages.qibla.cardinals.w}
        </span>

        <span className="absolute inset-3 rounded-full border border-dashed border-border/60" />
        <span className="absolute inset-8 rounded-full border border-border/50" />

        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${bearing}deg)` }}
          aria-hidden="true"
        >
          <KaabaIcon
            className="absolute top-5 left-1/2 size-5 text-primary"
            style={{ transform: `translateX(-50%) rotate(${-bearing}deg)` }}
          />
          <ArrowUp className="absolute top-12 left-1/2 size-10 -translate-x-1/2 text-primary" />
        </div>

        <span className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
      </div>

      <div>
        <p className="text-4xl font-semibold tracking-tight tabular-nums">
          {rounded}°
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.qibla.fromTrueNorth(cardinal)}
        </p>
        <p className="mx-auto mt-2 max-w-52 text-xs leading-relaxed text-muted-foreground">
          {messages.qibla.compassHint}
        </p>
      </div>
    </div>
  );
}
