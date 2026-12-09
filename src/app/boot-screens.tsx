import { AlertTriangle, MoonStar, ShieldAlert } from "lucide-react";
import { type ReactNode, useState } from "react";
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
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground">
        <MoonStar className="size-4" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight text-foreground">
        Nida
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
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);

    try {
      await onReset();
    } catch (resetError) {
      toast.add({
        id: "recovery-feedback",
        title: "Settings could not be reset",
        description: describeError(resetError),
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
            Settings need attention
          </h1>
          <CardDescription>
            Nida found a settings file it cannot read, probably because it was
            edited by hand or written by a newer version. Resetting removes only
            your saved location and calculation choices.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Alert>
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>What happened</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </Alert>

          <Button onClick={handleReset} disabled={resetting}>
            {resetting ? "Resetting…" : "Reset settings and continue"}
          </Button>
        </CardContent>
      </Card>
    </BootScreen>
  );
}
