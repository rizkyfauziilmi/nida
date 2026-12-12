import { FileAudio, Upload, X } from "lucide-react";
import { useMessages } from "@/app/language-context";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { useClearAdhanSound, usePickAdhanSound } from "@/hooks/queries/desktop";
import { describeError } from "@/lib/errors";
import type { AdhanPreferences } from "@/lib/ipc/settings";
import { notifyError } from "@/lib/notify";

export function AdhanSound({
  adhan,
  enabled,
  onChange,
}: {
  adhan: AdhanPreferences;
  enabled: boolean;
  onChange: (update: Partial<AdhanPreferences>) => void;
}) {
  const messages = useMessages();
  const pickSound = usePickAdhanSound();
  const clearSound = useClearAdhanSound();
  const custom = adhan.customSound !== null;
  const busy = pickSound.isPending || clearSound.isPending;

  const handlePick = async () => {
    try {
      const name = await pickSound.mutateAsync();
      if (name !== null) {
        onChange({ customSound: name });
      }
    } catch (error) {
      notifyError(messages.settings.adhan.soundPickFailed, {
        description: describeError(error, messages.errors.generic),
      });
    }
  };

  const handleClear = async () => {
    try {
      await clearSound.mutateAsync();
      onChange({ customSound: null });
    } catch (error) {
      notifyError(messages.settings.adhan.soundRemoveFailed, {
        description: describeError(error, messages.errors.generic),
      });
    }
  };

  return (
    <section className="px-5 py-4" aria-labelledby="adhan-sound-label">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p id="adhan-sound-label" className="text-sm font-medium">
            {messages.settings.adhan.sound}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {custom
              ? messages.settings.adhan.soundCustom
              : messages.settings.adhan.soundBundled}
          </p>
          {!enabled && (
            <p className="mt-1 text-xs text-muted-foreground">
              {messages.settings.adhan.soundOff}
            </p>
          )}
        </div>
        {!custom && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={!enabled || busy}
            onClick={handlePick}
          >
            <Upload aria-hidden="true" />
            {messages.settings.adhan.chooseSound}
          </Button>
        )}
      </div>

      {custom && (
        <Attachment className="mt-3">
          <AttachmentMedia>
            <FileAudio aria-hidden="true" />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{adhan.customSound}</AttachmentTitle>
            <AttachmentDescription>
              {messages.settings.adhan.soundStored}
            </AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              type="button"
              aria-label={messages.settings.adhan.chooseSound}
              title={messages.settings.adhan.chooseSound}
              disabled={!enabled || busy}
              onClick={handlePick}
            >
              <Upload aria-hidden="true" />
            </AttachmentAction>
            <AttachmentAction
              type="button"
              aria-label={messages.settings.adhan.useBundled}
              title={messages.settings.adhan.useBundled}
              disabled={!enabled || busy}
              onClick={handleClear}
            >
              <X aria-hidden="true" />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      )}
    </section>
  );
}
