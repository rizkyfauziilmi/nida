import { RefreshCw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  isLevelFilter,
  type LevelFilter,
  LOG_LEVELS,
  titleCase,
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
          aria-label="Search logs"
          placeholder="Search logs…"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </InputGroup>
      <Select
        items={LOG_LEVELS.map((value) => ({
          value,
          label: value === "all" ? "All levels" : titleCase(value),
        }))}
        value={level}
        onValueChange={(value) => {
          if (isLevelFilter(value)) onLevelChange(value);
        }}
      >
        <SelectTrigger aria-label="Filter log type" className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LOG_LEVELS.map((value) => (
            <SelectItem key={value} value={value}>
              {value === "all" ? "All levels" : titleCase(value)}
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
        Refresh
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
          Clear
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear application logs?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the local log history from this device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmClear}>
              Clear logs
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ReportBugDialog />
    </div>
  );
}
