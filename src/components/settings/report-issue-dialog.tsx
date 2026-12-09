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
import { openIssueReport } from "@/lib/ipc/logs";
import { notifyError } from "@/lib/notify";

export function ReportBugDialog({
  variant = "default",
}: {
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);

  const confirm = () => {
    setOpen(false);
    setReporting(true);
    void openIssueReport("bug", true)
      .catch((error: unknown) => {
        notifyError("Could not open the issue draft", {
          description: describeError(error),
        });
      })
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
            The newest log entries that fit are added to the issue form.
            Coordinates, labels, timezone, and other location fields are masked
            automatically. Older entries may be omitted. Review the logs before
            you submit.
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
