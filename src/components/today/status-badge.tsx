import { useMessages } from "@/app/language-context";
import { Badge } from "@/components/ui/badge";
import type { TimeStatus } from "@/lib/ipc/prayer";

export function StatusBadge({ status }: { status: TimeStatus }) {
  const messages = useMessages();

  return (
    <Badge variant={status === "estimated" ? "outline" : "secondary"}>
      {status === "estimated"
        ? messages.today.estimated
        : messages.today.adjusted}
    </Badge>
  );
}
