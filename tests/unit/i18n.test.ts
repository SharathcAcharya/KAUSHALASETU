import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, dictionaries, getDictionary, isValidLocale } from "@/lib/i18n";

function collectLeafKeys(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) return [prefix];
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) =>
      collectLeafKeys(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [prefix];
}

describe("i18n dictionaries & Kannada-first defaults", () => {
  it("defaults to Kannada (kn)", () => {
    expect(DEFAULT_LOCALE).toBe("kn");
    expect(getDictionary(undefined)).toBe(dictionaries.kn);
    expect(getDictionary("invalid-locale")).toBe(dictionaries.kn);
  });

  it("validates supported locales cleanly", () => {
    expect(isValidLocale("kn")).toBe(true);
    expect(isValidLocale("en")).toBe(true);
    expect(isValidLocale("tcy")).toBe(true);
    expect(isValidLocale("fr")).toBe(false);
  });

  it("maintains identical leaf key parity across kn, en, and tcy", () => {
    const knKeys = collectLeafKeys(dictionaries.kn).sort();
    const enKeys = collectLeafKeys(dictionaries.en).sort();
    const tcyKeys = collectLeafKeys(dictionaries.tcy).sort();
    expect(knKeys).toEqual(enKeys);
    expect(tcyKeys).toEqual(knKeys);
  });

  it("uses reviewed Tulu overrides and falls back cleanly to Kannada (never raw keys)", () => {
    expect(dictionaries.tcy.nav.artisans).toBe("ಕುಶಲಕರ್ಮಿಲು");
    expect(dictionaries.tcy.auth.emailLabel).toBe(dictionaries.kn.auth.emailLabel);
    expect(dictionaries.tcy.voice.modeVoiceTitle).toBe(dictionaries.kn.voice.modeVoiceTitle);
  });
});
