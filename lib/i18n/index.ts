import { en } from "./en";
import { kn } from "./kn";
import { tcy } from "./tcy";
import type { Locale, TranslationDictionary } from "./types";

export type { Locale, TranslationDictionary };

export const DEFAULT_LOCALE: Locale = "kn";
export const LOCALE_COOKIE_NAME = "ks_lang";

export const dictionaries: Record<Locale, TranslationDictionary> = {
  kn,
  en,
  tcy,
};

export function isValidLocale(value: unknown): value is Locale {
  return value === "kn" || value === "en" || value === "tcy";
}

export function getDictionary(locale?: string | null): TranslationDictionary {
  if (isValidLocale(locale)) {
    return dictionaries[locale];
  }
  return dictionaries[DEFAULT_LOCALE];
}
