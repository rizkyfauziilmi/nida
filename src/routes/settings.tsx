import {
  Bell,
  Info,
  MapPin,
  Monitor,
  ScrollText,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { useMessages } from "@/app/language-context";
import { AboutSection } from "@/components/settings/about-section";
import { AdhanSection } from "@/components/settings/adhan-section";
import { AppSection } from "@/components/settings/app-section";
import { LocationSection } from "@/components/settings/location-section";
import { LogsSection } from "@/components/settings/logs-section";
import { PrayerTimesSection } from "@/components/settings/prayer-times-section";
import { RemindersSection } from "@/components/settings/reminders-section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOpenIssueReport } from "@/hooks/queries/logs";
import { useSettingsDraft } from "@/hooks/use-settings-draft";
import { describeError } from "@/lib/errors";
import { notifyError } from "@/lib/notify";

const SECTIONS = [
  "location",
  "calculation",
  "reminders",
  "adhan",
  "app",
  "logs",
  "about",
] as const;

type SectionId = (typeof SECTIONS)[number];

export function SettingsRoute() {
  const messages = useMessages();
  const [params, setParams] = useSearchParams();
  const requestedSection = params.get("section");
  const section: SectionId = isSection(requestedSection)
    ? requestedSection
    : "location";

  const {
    draft,
    resetting,
    launchAtLogin,
    launchSaving,
    updateCalculation,
    updateLocation,
    updateLanguage,
    updateNotifications,
    updateAdhan,
    updateDesktop,
    handleLaunchAtLogin,
    handleReset,
  } = useSettingsDraft();
  const reportIssue = useOpenIssueReport();

  const handleFeatureRequest = () => {
    reportIssue.mutate(
      { kind: "feature" },
      {
        onError: (error) => {
          notifyError(messages.settings.logs.featureFailed, {
            description: describeError(error, messages.errors.generic),
          });
        },
      },
    );
  };

  const sections = [
    {
      id: "location",
      label: messages.settings.sections.location,
      icon: MapPin,
    },
    {
      id: "calculation",
      label: messages.settings.sections.calculation,
      icon: SlidersHorizontal,
    },
    {
      id: "reminders",
      label: messages.settings.sections.reminders,
      icon: Bell,
    },
    {
      id: "adhan",
      label: messages.settings.sections.adhan,
      icon: Volume2,
    },
    { id: "app", label: messages.settings.sections.app, icon: Monitor },
    { id: "logs", label: messages.settings.sections.logs, icon: ScrollText },
    { id: "about", label: messages.settings.sections.about, icon: Info },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {messages.settings.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.settings.intro}
        </p>
      </header>

      <Tabs
        orientation="vertical"
        value={section}
        onValueChange={(value) => {
          setParams({ section: String(value) }, { replace: true });
        }}
        className="flex-col gap-5 md:flex-row md:gap-8"
      >
        <TabsList className="h-auto w-full shrink-0 items-stretch gap-0.5 overflow-x-auto rounded-xl border border-border/70 bg-card p-1 md:sticky md:top-24 md:w-48 md:self-start">
          {sections.map((item) => {
            const Icon = item.icon;

            return (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className="justify-start gap-2 px-3 py-2 data-active:bg-secondary"
              >
                <Icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                {item.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="min-w-0 flex-1">
          <TabsContent value="location" keepMounted>
            <LocationSection
              location={draft.location}
              onChange={updateLocation}
            />
          </TabsContent>

          <TabsContent value="calculation" keepMounted>
            <PrayerTimesSection
              calculation={draft.calculation}
              onChange={updateCalculation}
            />
          </TabsContent>

          <TabsContent value="reminders" keepMounted>
            <RemindersSection
              notifications={draft.notifications}
              onChange={updateNotifications}
            />
          </TabsContent>

          <TabsContent value="adhan" keepMounted>
            <AdhanSection adhan={draft.adhan} onChange={updateAdhan} />
          </TabsContent>

          <TabsContent value="app" keepMounted>
            <AppSection
              desktop={draft.desktop}
              onDesktopChange={updateDesktop}
              language={draft.language}
              onLanguageChange={updateLanguage}
              launchAtLogin={launchAtLogin}
              launchSaving={launchSaving}
              onLaunchChange={handleLaunchAtLogin}
            />
          </TabsContent>

          <TabsContent value="logs" keepMounted>
            <LogsSection />
          </TabsContent>

          <TabsContent value="about" keepMounted>
            <AboutSection
              onReset={handleReset}
              resetting={resetting}
              onRequestFeature={() => void handleFeatureRequest()}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((item) => item === value);
}
