import { extractCraftFromSpeech, convertKannadaDigits } from "./craft-extractor";
import type {
  ArtisanOnboardingDraft,
  CraftCategorySlug,
  PreferredContactMethod,
  ServiceTypeCode,
} from "./onboarding-schema";

export type OnboardingStepId =
  | "name"
  | "location"
  | "craft"
  | "experience"
  | "skills"
  | "services"
  | "description"
  | "contact";

const DISTRICT_TOWN_MAP: { pattern: RegExp; district: string }[] = [
  {
    pattern:
      /\budupi\b|\bkundapura\b|\bkarkala\b|\bkaup\b|\bbrahmavar\b|\bbyndoor\b|\bhebri\b|ಉಡುಪಿ|ಕುಂದಾಪುರ|ಕಾರ್ಕಳ|ಕಾಪು|ಬ್ರಹ್ಮಾವರ|ಬೈಂದೂರು|ಹೆಬ್ರಿ/i,
    district: "Udupi",
  },
  {
    pattern:
      /\bmangalur|\bmangalore\b|\bmoodabidri\b|\bmoodbidri\b|\bbantwal\b|\bputtur\b|\bsullia\b|\bbeltangady\b|ಮಂಗಳೂರು|ಮೂಡುಬಿದಿರೆ|ಬಂಟ್ವಾಳ|ಪುತ್ತೂರು|ಸುಳ್ಯ|ಬೆಳ್ತಂಗಡಿ/i,
    district: "Dakshina Kannada",
  },
  {
    pattern:
      /\bkarwar\b|\bkumta\b|\bbhatkal\b|\bsirsi\b|\bhonnavar\b|\bankola\b|ಕಾರವಾರ|ಕುಮಟಾ|ಭಟ್ಕಳ|ಶಿರಸಿ|ಹೊನ್ನಾವರ|ಅಂಕೋಲ/i,
    district: "Uttara Kannada",
  },
];

const KANNADA_NUMBER_WORDS: { pattern: RegExp; value: number }[] = [
  { pattern: /(?:^|\s)ಒಂದು(?=\s|$)|(?:\bone\b)/gi, value: 1 },
  { pattern: /(?:^|\s)ಎರಡು(?=\s|$)|(?:\btwo\b)/gi, value: 2 },
  { pattern: /(?:^|\s)ಮೂರು(?=\s|$)|(?:\bthree\b)/gi, value: 3 },
  { pattern: /(?:^|\s)ನಾಲ್ಕು(?=\s|$)|(?:\bfour\b)/gi, value: 4 },
  { pattern: /(?:^|\s)ಐದು(?=\s|$)|(?:\bfive\b)/gi, value: 5 },
  { pattern: /(?:^|\s)ಆರು(?=\s|$)|(?:\bsix\b)/gi, value: 6 },
  { pattern: /(?:^|\s)ಏಳು(?=\s|$)|(?:\bseven\b)/gi, value: 7 },
  { pattern: /(?:^|\s)ಎಂಟು(?=\s|$)|(?:\beight\b)/gi, value: 8 },
  { pattern: /(?:^|\s)ಒಂಬತ್ತು(?=\s|$)|(?:\bnine\b)/gi, value: 9 },
  { pattern: /(?:^|\s)ಹತ್ತು(?=\s|$)|(?:\bten\b)/gi, value: 10 },
  { pattern: /(?:^|\s)ಹನ್ನೆರಡು(?=\s|$)|(?:\btwelve\b)/gi, value: 12 },
  { pattern: /(?:^|\s)ಹದಿನೈದು(?=\s|$)|(?:\bfifteen\b)/gi, value: 15 },
  { pattern: /(?:^|\s)ಇಪ್ಪತ್ತು(?=\s|$)|(?:\btwenty\b)/gi, value: 20 },
  { pattern: /(?:^|\s)ಇಪ್ಪತ್ತೈದು(?=\s|$)|(?:\btwenty[\s-]?five\b)/gi, value: 25 },
  { pattern: /(?:^|\s)ಮೂವತ್ತು(?=\s|$)|(?:\bthirty\b)/gi, value: 30 },
  { pattern: /(?:^|\s)ಮೂವತ್ತೈದು(?=\s|$)|(?:\bthirty[\s-]?five\b)/gi, value: 35 },
  { pattern: /(?:^|\s)ನಲವತ್ತು(?=\s|$)|(?:\bforty\b)/gi, value: 40 },
  { pattern: /(?:^|\s)ಐವತ್ತು(?=\s|$)|(?:\bfifty\b)/gi, value: 50 },
];

export function extractNameFromSpeech(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(
      /^(?:ನನ್ನ ಹೆಸರು|ನಾನು|ಹೆಸರು|my name is|i am|this is|name is)\s+/i,
      ""
    )
    .replace(/\s+(?:ಆಗಿದೆ|ಇದೆ|ಎಂದು|ಹೇಳುತ್ತೇನೆ)$/i, "")
    .replace(/[.!?]+$/, "")
    .trim();
  return cleaned.length >= 2 ? cleaned.slice(0, 120) : "";
}

export function extractLocationFromSpeech(raw: string): {
  location: string;
  district?: string;
} {
  const cleaned = raw
    .trim()
    .replace(
      /^(?:ನಾನು|ನಮ್ಮ ಊರು|ನನ್ನ ಊರು|ಊರು|i live in|i am from|i work in|from)\s+/i,
      ""
    )
    .replace(/\s*(?:ನಲ್ಲಿದ್ದೇನೆ|ನಲ್ಲಿ|ಇಂದ|ಯಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೇನೆ|ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೇನೆ)$/i, "")
    .replace(/[.!?]+$/, "")
    .trim();

  let district: string | undefined;
  for (const entry of DISTRICT_TOWN_MAP) {
    if (entry.pattern.test(raw)) {
      district = entry.district;
      break;
    }
  }

  return {
    location: cleaned.length >= 2 ? cleaned.slice(0, 120) : "",
    district,
  };
}

export function extractCraftCategoriesFromSpeech(
  raw: string
): CraftCategorySlug[] {
  const found = new Set<CraftCategorySlug>();
  if (
    /\bgold|\bsilver|\bjeweller|\bjewelry|\bgoldsmith|ಚಿನ್ನ|ಬೆಳ್ಳಿ|ಆಭರಣ|ಅಕ್ಕಸಾಲಿಗ|ಸರ|ಬಳೆ|ಕರಿಮಣಿ|ಮಲ್ಲಿಗೆ/i.test(
      raw
    )
  ) {
    found.add("goldsmith");
  }
  if (
    /\bwood|\bcarpenter|\bcarpentry|\btimber|\bteak|\bdoor|\bwindow|\bcarving|ಮರ|ಬಡಗಿ|ಸಾಗುವಾನಿ|ಹಲಸು|ಬಾಗಿಲು|ಕಿಟಕಿ|ಕೆತ್ತನೆ/i.test(
      raw
    )
  ) {
    found.add("carpentry");
  }
  if (
    /\bblacksmith|\biron|\bforge|\bbrass|\bcopper|ಕಮ್ಮಾರ|ಕಬ್ಬಿಣ|ತಾಮ್ರ|ಹಿತ್ತಾಳೆ|ಕೃಷಿ ಉಪಕರಣ/i.test(
      raw
    )
  ) {
    found.add("blacksmith");
  }
  if (
    /\bstone|\bsculpt|\bgranite|\btulasi\s*katte|ಶಿಲ್ಪ|ಕಲ್ಲು|ಕೃಷ್ಣಶಿಲೆ|ತುಳಸಿ\s*ಕಟ್ಟೆ/i.test(
      raw
    )
  ) {
    found.add("stone-sculpture");
  }
  if (
    found.size === 0 &&
    /\bcraft|\bartisan|\bvishwakarma|\btraditional|ಕರಕುಶಲ|ವಿಶ್ವಕರ್ಮ|ಪಾರಂಪರಿಕ|ಕಲೆ/i.test(
      raw
    )
  ) {
    found.add("other-traditional");
  }
  return Array.from(found);
}

export function extractExperienceFromSpeech(raw: string): {
  years?: number;
  ambiguousCandidates?: number[];
} {
  const normalized = convertKannadaDigits(raw);
  const candidates = new Set<number>();

  for (const m of normalized.matchAll(/\b(\d{1,2})\b/g)) {
    const val = Number(m[1]);
    if (val >= 0 && val <= 90) candidates.add(val);
  }

  for (const w of KANNADA_NUMBER_WORDS) {
    if (w.pattern.test(normalized)) {
      candidates.add(w.value);
    }
  }

  const list = Array.from(candidates);
  if (list.length === 1) {
    return { years: list[0] };
  }
  if (list.length > 1) {
    // User expressed uncertainty like "10 ಅಥವಾ 20 ವರ್ಷ" — never guess!
    return { ambiguousCandidates: list.slice(0, 3) };
  }
  return {};
}

export function extractSkillsListFromSpeech(raw: string): string[] {
  const base = extractCraftFromSpeech(raw);
  const items = new Set<string>(base.skills);

  // Split multi-item Kannada/English responses cleanly without discarding bespoke terms
  const segments = raw
    .split(/,|;|\band\b|ಮತ್ತು|ಹಾಗೂ|\n/i)
    .map((s) =>
      s
        .trim()
        .replace(/^(?:ನಾನು|ನಾವು|ಇವುಗಳನ್ನು ಮಾಡುತ್ತೇವೆ)\s+/i, "")
        .replace(/[.!?]+$/, "")
        .trim()
    )
    .filter((s) => s.length >= 2 && s.length <= 70);

  for (const seg of segments) {
    const coveredByCanonical = Array.from(items).some(
      (k) =>
        k.toLowerCase().includes(seg.toLowerCase()) ||
        seg.toLowerCase().includes(k.toLowerCase())
    );
    if (!coveredByCanonical) {
      items.add(seg);
    }
  }

  return Array.from(items).slice(0, 15);
}

export function extractContactFromSpeech(raw: string): {
  preferredContactMethod?: PreferredContactMethod;
  phone?: string;
  whatsapp?: string;
} {
  const normalized = convertKannadaDigits(raw).replace(/[\s-]+/g, "");
  const phoneMatch = normalized.match(/([6-9]\d{9})/);
  const phone = phoneMatch?.[1];

  let preferredContactMethod: PreferredContactMethod | undefined;
  if (/whatsapp|ವಾಟ್ಸಾಪ್|ವಾಟ್ಸ್ಆಪ್/i.test(raw)) {
    preferredContactMethod = "whatsapp";
  } else if (/phone|call|mobile|ಫೋನ್|ಕರೆ|ಮೊಬೈಲ್/i.test(raw) || phone) {
    preferredContactMethod = "phone";
  } else if (/platform|website|app|ಇಲ್ಲಿಯೇ|ವೆಬ್‌ಸೈಟ್|ವೇದಿಕೆ/i.test(raw)) {
    preferredContactMethod = "platform";
  }

  return {
    preferredContactMethod,
    phone,
    whatsapp: preferredContactMethod === "whatsapp" ? phone : undefined,
  };
}

/**
 * Merges a single spoken/typed conversational step answer into the current
 * ArtisanOnboardingDraft without ever overwriting verified existing details
 * with empty guesses.
 */
export function applyStepAnswerToDraft(
  step: OnboardingStepId,
  transcript: string,
  draft: ArtisanOnboardingDraft
): {
  nextDraft: ArtisanOnboardingDraft;
  understood: boolean;
  needsConfirmationMessage?: string;
} {
  const text = transcript.trim();
  if (!text) {
    return { nextDraft: draft, understood: false };
  }

  const next = structuredClone(draft);

  switch (step) {
    case "name": {
      const name = extractNameFromSpeech(text);
      if (!name) return { nextDraft: draft, understood: false };
      next.displayName = name;
      if (/[\u0C80-\u0CFF]/.test(name)) {
        next.nameKn = name;
      }
      return { nextDraft: next, understood: true };
    }

    case "location": {
      const loc = extractLocationFromSpeech(text);
      if (!loc.location) return { nextDraft: draft, understood: false };
      next.location = loc.location;
      if (loc.district) next.district = loc.district;
      return { nextDraft: next, understood: true };
    }

    case "craft": {
      const cats = extractCraftCategoriesFromSpeech(text);
      const extra = extractCraftFromSpeech(text);
      if (cats.length === 0) {
        return { nextDraft: draft, understood: false };
      }
      next.craftCategories = Array.from(new Set([...next.craftCategories, ...cats]));
      next.primaryCraft = next.primaryCraft || cats[0];
      if (extra.skills.length > 0) {
        next.skills = Array.from(new Set([...next.skills, ...extra.skills]));
      }
      return { nextDraft: next, understood: true };
    }

    case "experience": {
      const exp = extractExperienceFromSpeech(text);
      if (exp.ambiguousCandidates && exp.ambiguousCandidates.length > 1) {
        next.experienceYears = undefined;
        next.experienceAmbiguous = exp.ambiguousCandidates;
        return {
          nextDraft: next,
          understood: false,
          needsConfirmationMessage: `ನಿಮ್ಮ ಅನುಭವ ${exp.ambiguousCandidates.join(" ಅಥವಾ ")} ವರ್ಷಗಳಲ್ಲಿ ಯಾವುದು ಎಂದು ದಯವಿಟ್ಟು ಆಯ್ಕೆಮಾಡಿ.`,
        };
      }
      if (exp.years === undefined) {
        return { nextDraft: draft, understood: false };
      }
      next.experienceYears = exp.years;
      next.experienceAmbiguous = undefined;
      return { nextDraft: next, understood: true };
    }

    case "skills": {
      const extracted = extractSkillsListFromSpeech(text);
      if (extracted.length === 0) {
        return { nextDraft: draft, understood: false };
      }
      next.skills = Array.from(new Set([...next.skills, ...extracted]));
      const craftExtra = extractCraftFromSpeech(text);
      if (craftExtra.servicesOffered.length > 0) {
        next.servicesOffered = Array.from(
          new Set([
            ...next.servicesOffered,
            ...(craftExtra.servicesOffered as ServiceTypeCode[]),
          ])
        );
      }
      return { nextDraft: next, understood: true };
    }

    case "services": {
      const craftExtra = extractCraftFromSpeech(text);
      const services = new Set<ServiceTypeCode>(next.servicesOffered);
      for (const s of craftExtra.servicesOffered) {
        services.add(s as ServiceTypeCode);
      }
      if (/custom|ಕಸ್ಟಮ್|ಅಳತೆಗೆ|ಬೇಡಿಕೆಯಂತೆ|ಗ್ರಾಹಕರ ವಿನ್ಯಾಸ/i.test(text)) {
        services.add("custom");
      }
      if (/new|ಹೊಸ/i.test(text)) services.add("new_creation");
      if (/repair|ದುರಸ್ತಿ|ರಿಪೇರಿ/i.test(text)) services.add("repair");
      if (/traditional|ಪಾರಂಪರಿಕ|ಸಾಂಪ್ರದಾಯಿಕ/i.test(text)) services.add("traditional");
      if (/modern|ಆಧುನಿಕ/i.test(text)) services.add("modern");
      if (services.size === 0) services.add("custom");
      next.servicesOffered = Array.from(services);
      const customSkills = extractSkillsListFromSpeech(text);
      if (customSkills.length > 0) {
        next.skills = Array.from(new Set([...next.skills, ...customSkills]));
      }
      return { nextDraft: next, understood: true };
    }

    case "description": {
      if (text.length < 5) return { nextDraft: draft, understood: false };
      next.description = next.description
        ? `${next.description}\n${text}`
        : text;
      return { nextDraft: next, understood: true };
    }

    case "contact": {
      const contact = extractContactFromSpeech(text);
      if (contact.preferredContactMethod) {
        next.preferredContactMethod = contact.preferredContactMethod;
      }
      if (contact.phone) next.phone = contact.phone;
      if (contact.whatsapp) next.whatsapp = contact.whatsapp;
      return {
        nextDraft: next,
        understood: Boolean(contact.preferredContactMethod || contact.phone),
      };
    }
  }
}
