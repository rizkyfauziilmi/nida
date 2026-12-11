import { en, type Messages } from "@/lib/i18n/en";
import { id } from "@/lib/i18n/id";

export type { Messages } from "@/lib/i18n/en";

/** Every language the interface ships with. */
export type Language = "en" | "id";

export const LANGUAGES: readonly Language[] = ["en", "id"];

export const MESSAGES: Record<Language, Messages> = { en, id };

/** Autonyms, so the picker reads the same in every language. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  id: "Bahasa Indonesia",
};

export function isLanguage(value: string): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/**
 * First-run hint only. Once settings are saved, the stored language wins.
 * Nida ships English and Indonesian, so every other system locale gets English.
 */
export function detectLanguage(): Language {
  try {
    return navigator.language.toLowerCase().startsWith("id") ? "id" : "en";
  } catch {
    return "en";
  }
}
