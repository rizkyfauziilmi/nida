import { Play, Square } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { usePreviewAdhan, useStopAdhan } from "@/hooks/queries/desktop";
import { useAdhanPlaying } from "@/hooks/use-adhan-playing";
import { describeError } from "@/lib/errors";
import { notifyError } from "@/lib/notify";

export function AdhanPreview({
  volume,
  enabled,
  onVolumeChange,
}: {
  volume: number;
  enabled: boolean;
  onVolumeChange: (volume: number) => void;
}) {
  const messages = useMessages();
  const { playing } = useAdhanPlaying();
  const previewAdhan = usePreviewAdhan();
  const stopAdhan = useStopAdhan();

  const handlePreview = async () => {
    try {
      await previewAdhan.mutateAsync(volume);
    } catch (error) {
      notifyError(messages.settings.adhan.previewFailed, {
        description: describeError(error, messages.errors.generic),
      });
    }
  };

  const handleStop = async () => {
    try {
      await stopAdhan.mutateAsync();
    } catch (error) {
      notifyError(messages.settings.adhan.stopFailed, {
        description: describeError(error, messages.errors.generic),
      });
    }
  };

  return (
    <div className="px-5 py-4">
      <Field>
        <div className="flex items-center justify-between gap-4">
          <FieldLabel htmlFor="adhan-volume">
            {messages.settings.adhan.volume}
          </FieldLabel>
          <output htmlFor="adhan-volume" className="text-sm tabular-nums">
            {volume}%
          </output>
        </div>
        <input
          id="adhan-volume"
          type="range"
          min="0"
          max="100"
          step="1"
          value={volume}
          disabled={!enabled}
          aria-valuetext={`${volume}%`}
          onChange={(event) =>
            onVolumeChange(Number(event.currentTarget.value))
          }
          className="w-full cursor-pointer accent-primary disabled:cursor-not-allowed"
        />
        <FieldDescription>
          {messages.settings.adhan.previewBody}
        </FieldDescription>
      </Field>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!enabled || playing}
          onClick={handlePreview}
        >
          <Play aria-hidden="true" />
          {messages.settings.adhan.preview}
        </Button>
        {playing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleStop}
          >
            <Square aria-hidden="true" />
            {messages.settings.adhan.stop}
          </Button>
        )}
        {playing && (
          <span role="status" className="text-xs text-muted-foreground">
            {messages.settings.adhan.playing}
          </span>
        )}
      </div>
    </div>
  );
}
