import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/settings-context";
import { savedSettingsTitle } from "@/lib/domain/settings";
import { describeError } from "@/lib/errors";
import { getLaunchAtLogin, setLaunchAtLogin } from "@/lib/ipc/desktop";
import type {
  AdhanPreferences,
  AppSettings,
  DesktopPreferences,
  NotificationPreferences,
} from "@/lib/ipc/settings";
import { notifyError, notifySuccess, notifyWarning } from "@/lib/notify";

const CUSTOM_ANGLES_MESSAGE =
  "Calculation not saved. Enter both Fajr and Isha angles between 0 and 30 degrees.";

/** Draft settings with debounced persistence, mirroring `routes/settings.tsx`. */
export function useSettingsDraft() {
  const { settings, save, reset } = useSettings();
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
        const previous = savedRef.current;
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
          notifySuccess(savedSettingsTitle(previous, saved), {
            id: "settings-save",
          });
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

  const handleLaunchAtLogin = async (next: boolean) => {
    setLaunchSaving(true);

    try {
      const enabled = await setLaunchAtLogin(next);
      setLaunchAtLoginState(enabled);

      if (enabled === next) {
        notifySuccess(
          enabled ? "Launch at login enabled" : "Launch at login disabled",
          { id: "settings-save" },
        );
      } else {
        notifyWarning("Launch at login not changed", {
          id: "settings-save",
          description: "Your system did not accept the change.",
        });
      }
    } catch (error) {
      notifyError("Could not change launch at login", {
        id: "settings-save",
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

  return {
    draft,
    resetting,
    launchAtLogin,
    launchSaving,
    updateCalculation,
    updateLocation,
    updateNotifications,
    updateAdhan,
    updateDesktop,
    handleLaunchAtLogin,
    handleReset,
  };
}

function hasIncompleteAngles(settings: AppSettings): boolean {
  return (
    settings.calculation.method === "other" &&
    settings.calculation.customAngles === null
  );
}
