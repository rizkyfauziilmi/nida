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
    { id: "location", label: messages.settings.sections.location },
    { id: "calculation", label: messages.settings.sections.calculation },
    { id: "reminders", label: messages.settings.sections.reminders },
    { id: "adhan", label: messages.settings.sections.adhan },
    { id: "app", label: messages.settings.sections.app },
    { id: "logs", label: messages.settings.sections.logs },
    { id: "about", label: messages.settings.sections.about },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {messages.settings.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {messages.settings.intro}
          </p>
        </div>
      </header>

      <Tabs
        orientation="vertical"
        value={section}
        onValueChange={(value) => {
          setParams({ section: String(value) }, { replace: true });
        }}
        className="flex-col gap-5 md:flex-row md:gap-6"
      >
        <TabsList
          variant="line"
          className="h-auto w-full shrink-0 items-stretch overflow-x-auto md:sticky md:top-20 md:w-44 md:self-start"
        >
          {sections.map((item) => (
            <TabsTrigger key={item.id} value={item.id}>
              {item.label}
            </TabsTrigger>
          ))}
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
