import { Link } from "react-router";
import { useMessages } from "@/app/language-context";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="gap-0 py-0">
      <CardHeader className="border-b border-border/60 px-4 pt-3 pb-3!">
        <CardTitle className="text-sm" role="heading" aria-level={2}>
          {messages.settings.sections.calculation}
        </CardTitle>
      </CardHeader>
      <div className="px-4 py-3">
        <dl className="flex flex-col gap-2 text-xs">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">
              {messages.calculation.methodLabel}
            </dt>
            <dd className="text-right font-medium">
              {methodLabel(calculation.method, messages)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">
              {messages.calculation.asrLabel}
            </dt>
            <dd className="text-right font-medium">
              {madhabLabel(calculation.madhab, messages)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">
              {messages.calculation.highLatitudeLabel}
            </dt>
            <dd className="text-right font-medium">
              {highLatitudeLabel(calculation.highLatitudeRule, messages)}
            </dd>
          </div>
        </dl>

        <Link
          to="/settings?section=calculation"
          className="mt-3 inline-flex rounded-sm text-xs font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {messages.today.changeCalculation}
        </Link>
      </div>
    </Card>
  );
}
