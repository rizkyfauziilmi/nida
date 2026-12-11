import { Bug, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/app/language-context";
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
import { useOpenIssueReport } from "@/hooks/queries/logs";
import { describeError } from "@/lib/errors";
import { notifyError } from "@/lib/notify";

export function ReportBugDialog({
  variant = "default",
}: {
  variant?: "default" | "outline";
}) {
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const reportIssue = useOpenIssueReport();

  const confirm = () => {
    setOpen(false);
    reportIssue.mutate(
      { kind: "bug", includeLogs: true },
      {
        onError: (error) => {
          notifyError(messages.settings.logs.reportFailed, {
            description: describeError(error, messages.errors.generic),
          });
        },
      },
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant={variant}
            disabled={reportIssue.isPending}
          />
        }
      >
        <Bug aria-hidden="true" />
        {messages.settings.logs.report}
        <ExternalLink aria-hidden="true" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {messages.settings.logs.reportDialogTitle}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {messages.settings.logs.reportDialogBody}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm}>
            {messages.settings.logs.reportAction}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
