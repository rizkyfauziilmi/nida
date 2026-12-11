import { Link } from "react-router";
import {
  highLatitudeLabel,
  madhabLabel,
  methodLabel,
} from "@/lib/domain/calculation";
import type { AppSettings } from "@/lib/ipc/settings";

export function CalculationMeta({
  calculation,
}: {
  calculation: AppSettings["calculation"];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <p>
        {methodLabel(calculation.method)} · {madhabLabel(calculation.madhab)} ·{" "}
        {highLatitudeLabel(calculation.highLatitudeRule)}
      </p>
      <Link
        to="/settings?section=calculation"
        className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        Change calculation
      </Link>
    </div>
  );
}
