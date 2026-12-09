import { kn } from "./kn";
import type { TranslationDictionary } from "./types";

// Progressive Tulu (ತುಳು) dictionary in Kannada script.
// Untranslated keys safely fall back to Kannada (kn) — never raw keys or English.
// All Tulu strings should be reviewed with native Coastal Karnataka Tulu speakers.
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

const tcyOverrides: DeepPartial<TranslationDictionary> = {
  meta: {
    siteName: "ಕೌಶಲಸೇತು",
    tagline: "ಪರಂಪರೆದ ಕುಶಲಕರ್ಮಿಲೆನ ಡಿಜಿಟಲ್ ಭಂಡಾರ ಬೊಕ್ಕ ವ್ಯಾಪಾರ ಸಬಲೀಕರಣ ವೇದಿಕೆ",
  },
  languages: {
    selectorLabel: "ಬಾಸೆ",
    tuluNote: "ತುಳು ಬಾಸೆದ ಬೆಂಬಲ ಪ್ರಗತಿಡ್ ಉಂಡು; ಬಾಕಿ ಭಾಗೊಲು ಕನ್ನಡೊಡು ತೋಜುಂಡು.",
  },
  nav: {
    home: "ಮುಖಪುಟ",
    artisans: "ಕುಶಲಕರ್ಮಿಲು",
    heritage: "ಪರಂಪರೆ ಭಂಡಾರ",
    newEnquiry: "ವಿಚಾರಣೆ ಕಡಪುಲೆ",
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    login: "ಲಾಗಿನ್",
    logout: "ಲಾಗ್ ಔಟ್",
  },
  common: {
    search: "ನಾಡ್‌ಲೆ",
    save: "ಒರಿಪಾಲೆ",
    cancel: "ರದ್ದ್ ಮಲ್ಪುಲೆ",
    submit: "ಕಡಪುಲೆ",
    back: "ಪಿರವು",
    next: "ದುಂಬು",
  },
  home: {
    heroBadge: "ಕರಾವಳಿ ಕರ್ನಾಟಕದ ಪರಂಪರೆದ ಕಲಾ ಸೇತುವೆ",
    heroCtaBrowse: "ಕುಶಲಕರ್ಮಿಲೆನ್ ನಾಡ್‌ಲೆ",
    heroCtaRegister: "ಕುಶಲಕರ್ಮಿಯಾದ್ ನೋಂದಾಯಿಸಾಲೆ",
    heroCtaHeritage: "ಪರಂಪರೆ ಭಂಡಾರ ತೂಲೆ",
  },
};

function mergeDictionary(
  base: TranslationDictionary,
  overrides: DeepPartial<TranslationDictionary>
): TranslationDictionary {
  const result = structuredClone(base) as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(overrides)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = {
        ...(result[key] as Record<string, unknown>),
        ...(value as Record<string, unknown>),
      };
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as unknown as TranslationDictionary;
}

export const tcy: TranslationDictionary = mergeDictionary(kn, tcyOverrides);
