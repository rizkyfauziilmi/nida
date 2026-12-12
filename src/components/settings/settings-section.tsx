import type { ReactNode } from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <Card className="gap-0 py-0">
        <CardHeader className="border-b border-border/60 px-5 pt-4 pb-4!">
          <CardTitle role="heading" aria-level={2}>
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <div className="divide-y divide-border/60">{children}</div>
      </Card>
    </section>
  );
}

export function SettingRow({
  id,
  label,
  description,
  disabledReason,
  children,
  className,
}: {
  id: string;
  label: string;
  description?: string;
  disabledReason?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4",
        className,
      )}
    >
      <div className="min-w-0">
        <p id={`${id}-label`} className="text-sm font-medium">
          {label}
        </p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
        {disabledReason && (
          <p className="mt-1 text-xs text-muted-foreground">{disabledReason}</p>
        )}
      </div>
      <div className="shrink-0 sm:pt-0.5">{children}</div>
    </div>
  );
}
