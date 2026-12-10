import { Badge } from "@/components/ui/badge";
import type { TimeStatus } from "@/lib/ipc/prayer";

export function StatusBadge({ status }: { status: TimeStatus }) {
  return (
    <Badge variant={status === "estimated" ? "outline" : "secondary"}>
      {status === "estimated" ? "Estimated" : "Adjusted"}
    </Badge>
  );
}
