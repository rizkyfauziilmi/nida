import { RefreshCw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/app/language-context";
import {
  isLevelFilter,
  type LevelFilter,
  LOG_LEVELS,
} from "@/components/settings/log-levels";
import { ReportBugDialog } from "@/components/settings/report-issue-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { Messages } from "@/lib/i18n";

function levelLabel(value: LevelFilter, messages: Messages): string {
  return value === "all"
    ? messages.settings.logs.allLevels
    : messages.settings.logs.levels[value];
}

export function LogsToolbar({
  query,
  onQueryChange,
  level,
  onLevelChange,
  loading,
  canClear,
  onRefresh,
  onClear,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  level: LevelFilter;
  onLevelChange: (value: LevelFilter) => void;
  loading: boolean;
  canClear: boolean;
  onRefresh: () => void;
  onClear: () => Promise<boolean>;
}) {
  const messages = useMessages();
  const [clearOpen, setClearOpen] = useState(false);

  const confirmClear = async () => {
    if (await onClear()) setClearOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 py-4">
      <InputGroup className="min-w-52 flex-1">
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label={messages.settings.logs.searchLabel}
          placeholder={messages.settings.logs.searchPlaceholder}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </InputGroup>
      <Select
        items={LOG_LEVELS.map((value) => ({
          value,
          label: levelLabel(value, messages),
        }))}
        value={level}
        onValueChange={(value) => {
          if (isLevelFilter(value)) onLevelChange(value);
        }}
      >
        <SelectTrigger
          aria-label={messages.settings.logs.filterLabel}
          className="w-36"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LOG_LEVELS.map((value) => (
            <SelectItem key={value} value={value}>
              {levelLabel(value, messages)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={loading}
      >
        {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
        {messages.common.refresh}
      </Button>
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canClear}
            />
          }
        >
          <Trash2 aria-hidden="true" />
          {messages.settings.logs.clear}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {messages.settings.logs.clearDialogTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {messages.settings.logs.clearDialogBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmClear}>
              {messages.settings.logs.clearAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ReportBugDialog />
    </div>
  );
}
