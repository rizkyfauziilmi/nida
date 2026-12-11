import { useMessages } from "@/app/language-context";
import { Skeleton } from "@/components/ui/skeleton";

export function TodaySkeleton() {
  const messages = useMessages();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={messages.today.skeletonLabel}
      className="flex flex-col gap-4"
    >
      <div className="rounded-xl border border-border/70 bg-card p-5">
        <Skeleton className="h-3 w-20" />
        <div className="mt-3 flex items-start justify-between gap-4">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-8 w-20" />
        </div>
        <Skeleton className="mt-3 h-4 w-24" />
        <Skeleton className="mt-4 h-1.5 w-full" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        {["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3 last:border-b-0"
          >
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
      <span className="sr-only">{messages.today.skeletonBusy}</span>
    </div>
  );
}
