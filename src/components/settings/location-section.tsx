import { MapPin } from "lucide-react";
import { useState } from "react";
import { useMessages } from "@/app/language-context";
import { LocationStep } from "@/components/onboarding/location-step";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { coordinatesLabel } from "@/lib/domain/onboarding";
import type { LocationSelection } from "@/lib/ipc/settings";

export function LocationSection({
  location,
  onChange,
}: {
  location: LocationSelection;
  onChange: (location: LocationSelection) => void;
}) {
  const messages = useMessages();
  const [editing, setEditing] = useState(false);

  return (
    <SettingsSection
      title={messages.settings.location.title}
      description={messages.settings.location.description}
    >
      <div className="p-5">
        {editing ? (
          <div className="flex flex-col gap-4">
            <LocationStep
              value={location}
              showHeading={false}
              autoFocusSearch
              onChange={(next) => {
                onChange(next);
                setEditing(false);
              }}
            />
            <div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditing(false)}
              >
                {messages.common.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">{location.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {coordinatesLabel(location)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {location.timezone}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
            >
              {messages.settings.location.change}
            </Button>
          </div>
        )}
      </div>
    </SettingsSection>
  );
}
