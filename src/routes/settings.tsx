import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useSettings } from "@/app/settings-context";
import { AboutSection } from "@/components/settings/about-section";
import { AdhanSection } from "@/components/settings/adhan-section";
import { AppSection } from "@/components/settings/app-section";
import { LocationSection } from "@/components/settings/location-section";
import { LogsSection } from "@/components/settings/logs-section";
import { PrayerTimesSection } from "@/components/settings/prayer-times-section";
import { RemindersSection } from "@/components/settings/reminders-section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getLaunchAtLogin, setLaunchAtLogin } from "@/lib/desktop";
import { describeError } from "@/lib/errors";
import { openIssueReport } from "@/lib/logs";
import { notifyError, notifySuccess, notifyWarning } from "@/lib/notify";
import type {
  AdhanPreferences,
  AppSettings,
  DesktopPreferences,
  NotificationPreferences,
} from "@/lib/settings";

const SECTIONS = [
  { id: "location", label: "Location" },
  { id: "calculation", label: "Prayer times" },
  { id: "reminders", label: "Reminders" },
  { id: "adhan", label: "Adhan" },
  { id: "app", label: "App" },
  { id: "logs", label: "Logs" },
  { id: "about", label: "About" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const CUSTOM_ANGLES_MESSAGE =
  "Calculation not saved. Enter both Fajr and Isha angles between 0 and 30 degrees.";

export function SettingsRoute() {
  const { settings, save, reset } = useSettings();
  const [params, setParams] = useSearchParams();
  const requestedSection = params.get("section");
  const section: SectionId = isSection(requestedSection)
    ? requestedSection
    : "location";

  const [draft, setDraft] = useState(settings);
  const draftRef = useRef(draft);
  const savedRef = useRef(settings);
  const saveRef = useRef(save);
  saveRef.current = save;
  const revisionRef = useRef(0);
  const pendingRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const rerunRef = useRef(false);
  const savingPromiseRef = useRef<Promise<void> | null>(null);
  const discardRef = useRef(false);
  const [resetting, setResetting] = useState(false);
  const [launchAtLogin, setLaunchAtLoginState] = useState<boolean | null>(null);
  const [launchSaving, setLaunchSaving] = useState(false);

  const flush = useCallback((): Promise<void> => {
    if (savingRef.current) {
      rerunRef.current = true;
      return savingPromiseRef.current ?? Promise.resolve();
    }

    const revision = revisionRef.current;
    const latest = draftRef.current;
    const blocked = hasIncompleteAngles(latest);
    const target = blocked
      ? { ...latest, calculation: savedRef.current.calculation }
      : latest;

    if (JSON.stringify(target) === JSON.stringify(savedRef.current)) {
      if (blocked) {
        notifyWarning("Calculation not saved", {
          id: "settings-save",
          description: CUSTOM_ANGLES_MESSAGE,
        });
      }
      return Promise.resolve();
    }

    savingRef.current = true;

    const run = (async () => {
      try {
        const saved = await saveRef.current(target);
        savedRef.current = saved;

        if (!blocked && revisionRef.current === revision) {
          draftRef.current = saved;
          setDraft(saved);
        }

        if (blocked) {
          notifyWarning("Calculation not saved", {
            id: "settings-save",
            description: CUSTOM_ANGLES_MESSAGE,
          });
        } else if (revisionRef.current === revision) {
          notifySuccess("Settings saved", { id: "settings-save" });
        }
      } catch (error) {
        notifyError("Could not save settings", {
          id: "settings-save",
          description: describeError(error),
          action: { label: "Try again", onClick: () => void flush() },
        });
      } finally {
        savingRef.current = false;
        savingPromiseRef.current = null;

        if (rerunRef.current) {
          rerunRef.current = false;
          void flush();
        }
      }
    })();

    savingPromiseRef.current = run;
    return run;
  }, []);

  const scheduleSave = useCallback(() => {
    if (pendingRef.current !== null) {
      window.clearTimeout(pendingRef.current);
    }

    pendingRef.current = window.setTimeout(() => {
      pendingRef.current = null;
      void flush();
    }, 450);
  }, [flush]);

  const update = useCallback(
    (change: (current: AppSettings) => AppSettings) => {
      const next = change(draftRef.current);
      draftRef.current = next;
      revisionRef.current += 1;
      setDraft(next);
      scheduleSave();
    },
    [scheduleSave],
  );

  const updateCalculation = useCallback(
    (calculation: AppSettings["calculation"]) =>
      update((current) => ({ ...current, calculation })),
    [update],
  );

  const updateLocation = useCallback(
    (location: AppSettings["location"]) =>
      update((current) => ({ ...current, location })),
    [update],
  );

  const updateNotifications = useCallback(
    (change: Partial<NotificationPreferences>) =>
      update((current) => ({
        ...current,
        notifications: { ...current.notifications, ...change },
      })),
    [update],
  );

  const updateAdhan = useCallback(
    (change: Partial<AdhanPreferences>) =>
      update((current) => ({
        ...current,
        adhan: { ...current.adhan, ...change },
      })),
    [update],
  );

  const updateDesktop = useCallback(
    (change: Partial<DesktopPreferences>) =>
      update((current) => ({
        ...current,
        desktop: { ...current.desktop, ...change },
      })),
    [update],
  );

  useEffect(() => {
    let cancelled = false;

    getLaunchAtLogin()
      .then((enabled) => {
        if (!cancelled) {
          setLaunchAtLoginState(enabled);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setLaunchAtLoginState(false);
          notifyError("Could not check launch at login", {
            description: describeError(error),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pendingRef.current !== null) {
        window.clearTimeout(pendingRef.current);
        pendingRef.current = null;
      }

      if (!discardRef.current) {
        void flush();
      }
    };
  }, [flush]);

  const handleFeatureRequest = async () => {
    try {
      await openIssueReport("feature");
    } catch (error) {
      notifyError("Could not open the feature request", {
        description: describeError(error),
      });
    }
  };

  const handleLaunchAtLogin = async (next: boolean) => {
    setLaunchSaving(true);

    try {
      setLaunchAtLoginState(await setLaunchAtLogin(next));
    } catch (error) {
      notifyError("Could not change launch at login", {
        description: describeError(error),
      });
    } finally {
      setLaunchSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    discardRef.current = true;

    if (pendingRef.current !== null) {
      window.clearTimeout(pendingRef.current);
      pendingRef.current = null;
    }

    try {
      await savingPromiseRef.current;
      await reset();
    } catch (error) {
      discardRef.current = false;
      notifyError("Could not reset Nida", {
        description: describeError(error),
      });
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Changes save automatically and stay on this device.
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
          {SECTIONS.map((item) => (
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
  return SECTIONS.some((item) => item.id === value);
}

function hasIncompleteAngles(settings: AppSettings): boolean {
  return (
    settings.calculation.method === "other" &&
    settings.calculation.customAngles === null
  );
}
