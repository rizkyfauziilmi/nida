import { MapPin } from "lucide-react";
import { useLanguage } from "@/app/language-context";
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

  return (
    <header>
      <p className="text-sm text-muted-foreground">
        {formatDateLabel(date, locale)}
      </p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight">
        {locationLabel}
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="size-3.5" aria-hidden="true" />
        {timezone}
      </p>
    </header>
  );
}
