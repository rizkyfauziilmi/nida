import { Bug, ExternalLink } from "lucide-react";
import { useState } from "react";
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
import { describeError } from "@/lib/errors";
import { openIssueReport } from "@/lib/logs";

export function ReportBugDialog({
  onError,
  variant = "default",
}: {
  onError: (message: string) => void;
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);

  const confirm = () => {
    setOpen(false);
    setReporting(true);
    void openIssueReport("bug", true)
      .catch((error: unknown) => onError(describeError(error)))
      .finally(() => setReporting(false));
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant={variant}
            disabled={reporting}
          />
        }
      >
        <Bug aria-hidden="true" />
        Report a Bug
        <ExternalLink aria-hidden="true" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Include diagnostics in GitHub draft?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The latest log entries will be added to the issue URL. Coordinates,
            labels, timezone, and other location fields are masked
            automatically. Review the remaining logs before you submit.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={confirm}>Create Issue</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
