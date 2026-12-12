import { Check } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { cn } from "@/lib/utils";

export const ONBOARDING_STEPS = [
  { id: "preferences" },
  { id: "location" },
  { id: "calculation" },
  { id: "review" },
] as const;

export function SetupStepper({ stepIndex }: { stepIndex: number }) {
  const messages = useMessages();

  return (
    <ol
      aria-label={messages.onboarding.stepsLabel}
      className="grid grid-cols-4 gap-2"
    >
      {ONBOARDING_STEPS.map((item, index) => {
        const complete = index < stepIndex;
        const current = index === stepIndex;

        return (
          <li
            key={item.id}
            aria-current={current ? "step" : undefined}
            className="flex min-w-0 flex-col gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-full rounded-full",
                complete || current ? "bg-primary" : "bg-muted",
              )}
            />
            <span
              className={cn(
                "flex items-center gap-1.5 text-xs",
                current
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {complete ? (
                <Check className="size-3 shrink-0" aria-hidden="true" />
              ) : (
                <span className="tabular-nums">{index + 1}</span>
              )}
              <span className="truncate">
                {messages.onboarding.steps[item.id]}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
