import type { ReactNode } from "react";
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
    <section
      aria-label={title}
      className="overflow-hidden rounded-xl border border-border/70 bg-card"
    >
      <header className="border-b border-border/60 px-5 py-4">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </header>
      <div className="divide-y divide-border/60">{children}</div>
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
        "flex items-start justify-between gap-4 px-5 py-4",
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
      <div className="shrink-0 pt-0.5">{children}</div>
    </div>
  );
}
