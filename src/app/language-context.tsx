import { createContext, type ReactNode, useContext, useEffect } from "react";
import { type Language, MESSAGES, type Messages } from "@/lib/i18n";

type LanguageContextValue = {
  language: Language;
  messages: Messages;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{ language, messages: MESSAGES[language] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): Language {
  const context = useContext(LanguageContext);

  if (context === null) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }

  return context.language;
}

export function useMessages(): Messages {
  const context = useContext(LanguageContext);

  if (context === null) {
    throw new Error("useMessages must be used within a LanguageProvider");
  }

  return context.messages;
}
