import { createContext, type ReactNode, useContext } from "react";
import type { AppSettings } from "@/lib/ipc/settings";

type SettingsContextValue = {
  settings: AppSettings;
  save: (settings: AppSettings) => Promise<AppSettings>;
  /** Delete saved settings and return to a fresh onboarding. */
  reset: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({
  value,
  children,
}: {
  value: SettingsContextValue;
  children: ReactNode;
}) {
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);

  if (context === null) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }

  return context;
}
