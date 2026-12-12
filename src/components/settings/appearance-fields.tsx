import { Monitor, Moon, Sun } from "lucide-react";
import { useMessages } from "@/app/language-context";
import { type Theme, useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGE_NAMES, LANGUAGES, type Language } from "@/lib/i18n";

export function AppearanceFields({
  language,
  onLanguageChange,
  themeValue,
  onThemeChange,
}: {
  language: Language;
  onLanguageChange: (language: Language) => void;
  themeValue?: Theme;
  onThemeChange?: (theme: Theme) => void;
}) {
  const messages = useMessages();
  const { theme, setTheme } = useTheme();

  const themes = [
    { value: "light", label: messages.settings.app.themes.light, icon: Sun },
    { value: "dark", label: messages.settings.app.themes.dark, icon: Moon },
    {
      value: "system",
      label: messages.settings.app.themes.system,
      icon: Monitor,
    },
  ] as const;

  return (
    <>
      <div className="px-5 py-4">
        <p className="mb-2 text-sm font-medium">
          {messages.settings.app.theme}
        </p>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {themes.map((option) => {
            const Icon = option.icon;
            const active = (themeValue ?? theme) === option.value;

            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                className="justify-center"
                aria-pressed={active}
                onClick={() => {
                  setTheme(option.value);
                  onThemeChange?.(option.value);
                }}
              >
                <Icon aria-hidden="true" />
                {option.label}
              </Button>
            );
          })}
        </div>
        <FieldDescription>{messages.settings.app.themeBody}</FieldDescription>
      </div>

      <div className="px-5 py-4">
        <Field>
          <FieldLabel htmlFor="language">
            {messages.settings.app.language}
          </FieldLabel>
          <Select
            items={LANGUAGES.map((value) => ({
              value,
              label: LANGUAGE_NAMES[value],
            }))}
            value={language}
            onValueChange={(next) => {
              if (next === "en" || next === "id") {
                onLanguageChange(next);
              }
            }}
          >
            <SelectTrigger id="language" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((value) => (
                <SelectItem key={value} value={value}>
                  {LANGUAGE_NAMES[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {messages.settings.app.languageBody}
          </FieldDescription>
        </Field>
      </div>
    </>
  );
}
