import { ChevronDown, Minus } from "lucide-react";
import { useLanguage, useMessages } from "@/app/language-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { LogEntry, LogLevel } from "@/lib/ipc/logs";

export function LogRow({ entry }: { entry: LogEntry }) {
  const messages = useMessages();
  const locale = useLanguage();
  const hasDetail = entry.detail !== null;

  return (
    <li className="px-5 py-3">
      <Collapsible disabled={!hasDetail}>
        <div className="flex items-start gap-3">
          <Badge variant={levelVariant(entry.level)}>{entry.level}</Badge>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm">{entry.message}</span>
            <span className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <span>{entry.source}</span>
              <time dateTime={entry.timestamp}>
                {formatTimestamp(entry.timestamp, locale)}
              </time>
            </span>
          </span>
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!hasDetail}
              />
            }
          >
            {hasDetail ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <Minus aria-hidden="true" />
            )}
            {hasDetail
              ? messages.settings.logs.details
              : messages.settings.logs.noDetails}
          </CollapsibleTrigger>
        </div>
        {hasDetail && (
          <CollapsibleContent className="mt-3 rounded-lg bg-muted/50 p-3 text-xs">
            <pre className="overflow-x-auto whitespace-pre-wrap break-words">
              {JSON.stringify(entry.detail, null, 2)}
            </pre>
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  );
}

function levelVariant(
  level: LogLevel,
): "default" | "destructive" | "secondary" | "outline" {
  if (level === "error") return "destructive";
  if (level === "warn") return "secondary";
  if (level === "info") return "default";
  return "outline";
}

function formatTimestamp(value: string, locale: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString(locale);
}
