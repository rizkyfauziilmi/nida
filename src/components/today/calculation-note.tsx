import { Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function CalculationNote({ notes }: { notes: string[] }) {
  if (notes.length === 0) {
    return null;
  }

  return (
    <Alert>
      <Info aria-hidden="true" />
      <AlertTitle>Calculation note</AlertTitle>
      <AlertDescription>
        <ul className="list-disc space-y-1 pl-4">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
