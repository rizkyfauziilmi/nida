import { useMessages } from "@/app/language-context";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function TodaySkeleton() {
  const messages = useMessages();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={messages.today.skeletonLabel}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Card className="gap-0 border border-primary/15 bg-primary/[0.03] py-5 shadow-none ring-0 dark:bg-primary/[0.06]">
          <div className="px-5">
            <Skeleton className="h-3 w-24" />
            <div className="mt-3 flex items-start justify-between gap-4">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-9 w-24" />
            </div>
            <Skeleton className="mt-3 h-4 w-24" />
            <Skeleton className="mt-5 h-1.5 w-full" />
          </div>
        </Card>

        <Card className="gap-0 py-0">
          <div className="border-b border-border/60 px-5 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-2 h-3 w-56" />
          </div>
          {["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 border-b border-border/60 px-5 py-3.5 last:border-b-0"
            >
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </Card>
      </div>
      ,
      <div className="flex min-w-0 flex-col gap-4">
        <Card className="gap-0 py-5">
          <div className="flex flex-col items-center gap-4 px-5">
            <Skeleton className="h-4 w-20 self-start" />
            <Skeleton className="size-40 rounded-full" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-4 w-36" />
          </div>
        </Card>

        <Card className="gap-0 py-0">
          <div className="flex items-center gap-3 px-4 py-4">
            <Skeleton className="size-5 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        </Card>

        <Card className="gap-0 py-0">
          <div className="border-b border-border/60 px-4 py-3">
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex flex-col gap-2 px-4 py-3">
            {["method", "asr", "high-latitude"].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between gap-3"
              >
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        </Card>
      </div>
      <span className="sr-only">{messages.today.skeletonBusy}</span>
    </div>
  );
}
