import { useMessages } from "@/app/language-context";
import { AppearanceFields } from "@/components/settings/appearance-fields";
import { SettingsSection } from "@/components/settings/settings-section";
import type { Theme } from "@/components/theme-provider";
import type { Language } from "@/lib/i18n";

export function PreferencesStep({
  language,
  theme,
  onLanguageChange,
  onThemeChange,
}: {
  language: Language;
  theme: Theme;
  onLanguageChange: (language: Language) => void;
  onThemeChange: (theme: Theme) => void;
}) {
  const messages = useMessages();

  return (
    <SettingsSection
      title={messages.onboarding.preferencesTitle}
      description={messages.onboarding.preferencesBody}
    >
      <AppearanceFields
        language={language}
        onLanguageChange={onLanguageChange}
        themeValue={theme}
        onThemeChange={onThemeChange}
      />
    </SettingsSection>
  );
}
