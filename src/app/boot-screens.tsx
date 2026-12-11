import { AlertTriangle, ShieldAlert } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useMessages } from "@/app/language-context";
import { BrandMark } from "@/components/brand-mark";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { describeError } from "@/lib/errors";

export function BootScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export function BootBrand() {
  const messages = useMessages();

  return (
    <div className="flex items-center gap-2">
      <BrandMark />
      <span className="text-sm font-semibold tracking-tight text-foreground">
        {messages.brand.name}
      </span>
    </div>
  );
}

export function RecoveryScreen({
  message,
  onReset,
}: {
  message: string;
  onReset: () => Promise<void>;
}) {
  const messages = useMessages();
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);

    try {
      await onReset();
    } catch (resetError) {
      toast.add({
        id: "recovery-feedback",
        title: messages.boot.resetFailed,
        description: describeError(resetError, messages.errors.generic),
        type: "error",
      });
      setResetting(false);
    }
  };

  return (
    <BootScreen>
      <Card className="w-full max-w-md">
        <CardHeader>
          <BootBrand />
          <h1 className="flex items-center gap-2 font-heading text-base leading-snug font-medium">
            <ShieldAlert className="size-5" aria-hidden="true" />
            {messages.boot.recoveryTitle}
          </h1>
          <CardDescription>{messages.boot.recoveryBody}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Alert>
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>{messages.boot.whatHappened}</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </Alert>

          <Button onClick={handleReset} disabled={resetting}>
            {resetting
              ? messages.boot.resetting
              : messages.boot.resetSettingsAndContinue}
          </Button>
        </CardContent>
      </Card>
    </BootScreen>
  );
}
