import { MapPin } from "lucide-react";
import { useLanguage, useMessages } from "@/app/language-context";
import { formatDateLabel } from "@/lib/domain/datetime";

export function TodayHeader({
  date,
  locationLabel,
  timezone,
}: {
  date: string;
  locationLabel: string;
  timezone: string;
}) {
  const locale = useLanguage();
  const messages = useMessages();

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-border/60 pb-5">
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {messages.nav.today}
        </p>
        <h1 className="mt-1.5 truncate text-2xl font-semibold tracking-tight">
          {locationLabel}
        </h1>
      </div>

      <div className="flex flex-col items-start gap-1 sm:items-end">
        <p className="text-sm text-muted-foreground">
          {formatDateLabel(date, locale)}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {timezone}
        </p>
      </div>
    </header>
  );
}
