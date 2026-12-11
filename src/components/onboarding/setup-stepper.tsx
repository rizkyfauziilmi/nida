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
            className="flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                complete &&
                  "border-transparent bg-primary text-primary-foreground",
                current && "border-foreground text-foreground",
                !complete && !current && "border-border text-muted-foreground",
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
              {messages.onboarding.steps[item.id]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
