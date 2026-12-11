import { Link } from "react-router";
import { useMessages } from "@/app/language-context";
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
  const messages = useMessages();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <p>
        {methodLabel(calculation.method, messages)} ·{" "}
        {madhabLabel(calculation.madhab, messages)} ·{" "}
        {highLatitudeLabel(calculation.highLatitudeRule, messages)}
      </p>
      <Link
        to="/settings?section=calculation"
        className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {messages.today.changeCalculation}
      </Link>
    </div>
  );
}
