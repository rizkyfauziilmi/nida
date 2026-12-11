import { describe, expect, it } from "vitest";
import {
  detectLanguage,
  isLanguage,
  LANGUAGE_NAMES,
  MESSAGES,
} from "@/lib/i18n";

describe("language catalogues", () => {
  it("provides English and Indonesian message catalogues", () => {
    expect(MESSAGES.en.prayers.fajr).toBe("Fajr");
    expect(MESSAGES.id.prayers.fajr).toBe("Subuh");
    expect(MESSAGES.id.prayers.dhuhr).toBe("Dzuhur");
  });

  it("recognizes only the shipped languages", () => {
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("id")).toBe(true);
    expect(isLanguage("ar")).toBe(false);
    expect(LANGUAGE_NAMES.id).toBe("Bahasa Indonesia");
  });

  it("uses Indonesian system language for first run", () => {
    const language = Object.getOwnPropertyDescriptor(navigator, "language");
    Object.defineProperty(navigator, "language", {
      configurable: true,
      value: "id-ID",
    });

    expect(detectLanguage()).toBe("id");

    if (language) {
      Object.defineProperty(navigator, "language", language);
    }
  });
});
