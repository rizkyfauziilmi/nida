import { AlertTriangle, RefreshCw } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function PrayerTimesError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const messages = useMessages();

  return (
    <Alert variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{messages.today.errorTitle}</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onRetry}
        >
          <RefreshCw aria-hidden="true" />
          {messages.common.tryAgain}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
