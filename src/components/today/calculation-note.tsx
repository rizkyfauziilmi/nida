import { Info } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Note } from "@/lib/ipc/prayer";

export function CalculationNote({ notes }: { notes: Note[] }) {
  const messages = useMessages();

  if (notes.length === 0) {
    return null;
  }

  return (
    <Alert>
      <Info aria-hidden="true" />
      <AlertTitle>{messages.today.calculationNoteTitle}</AlertTitle>
      <AlertDescription>
        <ul className="list-disc space-y-1 pl-4">
          {notes.map((note) => (
            <li key={JSON.stringify(note)}>{describeNote(note, messages)}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

function describeNote(
  note: Note,
  messages: ReturnType<typeof useMessages>,
): string {
  if (note.code === "estimated") {
    return messages.today.noteEstimated;
  }

  return messages.today.noteReferenceLatitude(
    note.referenceLatitude.toFixed(3),
    messages.today.noteReasons[note.reason],
    note.requestedLatitude.toFixed(3),
  );
}
