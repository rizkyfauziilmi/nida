import { useCallback, useEffect, useRef, useState } from "react";
import { useMessages } from "@/app/language-context";
import { useSettings } from "@/app/settings-context";
import { toast } from "@/components/ui/toast";
import { useLaunchAtLogin, useSetLaunchAtLogin } from "@/hooks/queries/desktop";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import { savedSettingsTitle } from "@/lib/domain/settings";
import { describeError } from "@/lib/errors";
import type {
  AdhanPreferences,
  AppSettings,
  DesktopPreferences,
  NotificationPreferences,
} from "@/lib/ipc/settings";
import { notifyError, notifyWarning } from "@/lib/notify";

/** Draft settings with debounced persistence, mirroring `routes/settings.tsx`. */
export function useSettingsDraft() {
  const messages = useMessages();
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
  const launchAtLoginQuery = useLaunchAtLogin();
  const setLaunchAtLogin = useSetLaunchAtLogin();
  const launchAtLogin = launchAtLoginQuery.isError
    ? false
    : (launchAtLoginQuery.data ?? null);

  useQueryErrorToast(
    launchAtLoginQuery.error,
    messages.settings.save.checkLaunchFailed,
  );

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
        notifyWarning(messages.settings.save.calculationNotSaved, {
          id: "settings-save",
          description: messages.settings.save.incompleteAngles,
        });
      }
      return Promise.resolve();
    }

    savingRef.current = true;

    const run = (async () => {
      try {
        const previous = savedRef.current;
        const loadingToast = {
          id: "settings-save",
          title: messages.settings.save.saving,
          priority: "low" as const,
        };
        const saved = await toast.promise(saveRef.current(target), {
          loading: loadingToast,
          success: (result: AppSettings) => ({
            title: savedSettingsTitle(previous, result, messages),
            priority: "low",
            timeout: 5000,
          }),
          error: (error: unknown) => ({
            title: messages.settings.save.saveFailed,
            description: describeError(error, messages.errors.generic),
            priority: "high",
            timeout: 8000,
            actionProps: {
              children: messages.common.tryAgain,
              onClick: () => void flush(),
            },
          }),
        });
        savedRef.current = saved;

        if (!blocked && revisionRef.current === revision) {
          draftRef.current = saved;
          setDraft(saved);
        }

        if (blocked) {
          notifyWarning(messages.settings.save.calculationNotSaved, {
            id: "settings-save",
            description: messages.settings.save.incompleteAngles,
          });
        }
      } catch {
        // The promise toast already reports the error and provides the retry action.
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
  }, [messages]);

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

  const updateLanguage = useCallback(
    (language: AppSettings["language"]) =>
      update((current) => ({ ...current, language })),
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
    try {
      const loadingToast = {
        id: "settings-save",
        title: next
          ? messages.settings.save.launchTurningOn
          : messages.settings.save.launchTurningOff,
        priority: "low" as const,
      };
      const enabled = await toast.promise(setLaunchAtLogin.mutateAsync(next), {
        loading: loadingToast,
        success: (value: boolean) => ({
          title:
            value === next
              ? value
                ? messages.settings.save.launchEnabled
                : messages.settings.save.launchDisabled
              : messages.settings.save.launchNotChanged,
          priority: "low",
          timeout: 5000,
        }),
        error: (error: unknown) => ({
          title: messages.settings.save.launchChangeFailed,
          description: describeError(error, messages.errors.generic),
          priority: "high",
          timeout: 8000,
        }),
      });

      if (enabled !== next) {
        notifyWarning(messages.settings.save.launchNotChanged, {
          id: "settings-save",
          description: messages.settings.save.systemDidNotAccept,
        });
      }
    } catch {
      // The promise toast already reports the error.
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
      notifyError(messages.settings.save.resetFailed, {
        description: describeError(error, messages.errors.generic),
      });
      setResetting(false);
    }
  };

  return {
    draft,
    resetting,
    launchAtLogin,
    launchSaving: setLaunchAtLogin.isPending,
    updateCalculation,
    updateLocation,
    updateLanguage,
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
