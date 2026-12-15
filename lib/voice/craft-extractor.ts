export interface ExtractedCraftData {
  craftCategory?: string;
  skills: string[];
  servicesOffered: string[];
  yearsExperience?: number;
  materials?: string;
  productName?: string;
  description: string;
}

const KNOWN_ITEMS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bmallige\s*sara\b|ಮಲ್ಲಿಗೆ\s*ಸರ/i, label: "Mallige Sara (ಮಲ್ಲಿಗೆ ಸರ)" },
  { pattern: /\bkarimani\b|ಕರಿಮಣಿ/i, label: "Karimani (ಕರಿಮಣಿ)" },
  { pattern: /\bkasatali\b|\bkasu\s*tali\b|ಕಾಸುತಾಳಿ|ಕಾಸು\s*ತಾಳಿ/i, label: "Kasatali (ಕಾಸುತಾಳಿ)" },
  { pattern: /\bmangalsutra\b|ಮಂಗಳಸೂತ್ರ/i, label: "Mangalsutra (ಮಂಗಳಸೂತ್ರ)" },
  { pattern: /\bbangles?\b|ಬಳೆ/i, label: "Bangles (ಬಳೆ)" },
  { pattern: /\brings?\b|ಉಂಗುರ/i, label: "Rings (ಉಂಗುರ)" },
  { pattern: /\bchains?\b|ಸರ/i, label: "Chains (ಸರ)" },
  { pattern: /\bearrings?\b|\bearings?\b|ಕಿವಿಯೋಲೆ|ಜುಮಕಿ/i, label: "Earrings (ಕಿವಿಯೋಲೆ)" },
  { pattern: /\bnecklace\b|ಹಾರ/i, label: "Necklace (ಹಾರ)" },
  { pattern: /\bpooja\b|ಪೂಜಾ\s*ಸಾಮಗ್ರಿ/i, label: "Pooja Articles (ಪೂಜಾ ಸಾಮಗ್ರಿ)" },
  { pattern: /\bdoor\b|ಬಾಗಿಲು/i, label: "Wooden Doors (ಮರದ ಬಾಗಿಲು)" },
  { pattern: /\bwindow\b|ಕಿಟಕಿ/i, label: "Wooden Windows (ಕಿಟಕಿ)" },
  { pattern: /\btulasi\s*katte\b|ತುಳಸಿ\s*ಕಟ್ಟೆ/i, label: "Tulasi Katte (ತುಳಸಿ ಕಟ್ಟೆ)" },
];

const MATERIAL_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b22k\s*gold\b|\b22\s*karat\b/i, label: "22K Gold" },
  { pattern: /\b24k\s*gold\b/i, label: "24K Gold" },
  { pattern: /\bgold\b|ಚಿನ್ನ/i, label: "Gold (ಚಿನ್ನ)" },
  { pattern: /\bsilver\b|ಬೆಳ್ಳಿ/i, label: "Silver (ಬೆಳ್ಳಿ)" },
  { pattern: /\bteak\b|ಸಾಗುವಾನಿ/i, label: "Teak Wood (ಸಾಗುವಾನಿ)" },
  { pattern: /\bjackfruit\b|ಹಲಸು|ಹಲಸಿನ/i, label: "Jackfruit Wood (ಹಲಸಿನ ಮರ)" },
  { pattern: /\bgranite\b|\bstone\b|ಕಲ್ಲು|ಕೃಷ್ಣಶಿಲೆ/i, label: "Stone (ಶಿಲೆ)" },
  { pattern: /\biron\b|ಕಬ್ಬಿಣ/i, label: "Iron (ಕಬ್ಬಿಣ)" },
  { pattern: /\bbrass\b|ಹಿತ್ತಾಳೆ/i, label: "Brass (ಹಿತ್ತಾಳೆ)" },
  { pattern: /\bcopper\b|ತಾಮ್ರ/i, label: "Copper (ತಾಮ್ರ)" },
];

export function convertKannadaDigits(input: string): string {
  const map: Record<string, string> = {
    "೦": "0",
    "೧": "1",
    "೨": "2",
    "೩": "3",
    "೪": "4",
    "೫": "5",
    "೬": "6",
    "೭": "7",
    "೮": "8",
    "೯": "9",
  };
  return input.replace(/[೦-೯]/g, (d) => map[d] ?? d);
}

export function extractCraftFromSpeech(rawTranscript: string): ExtractedCraftData {
  const text = rawTranscript.trim();
  const normalized = convertKannadaDigits(text);

  // 1. Craft category detection
  let craftCategory: string | undefined;
  if (/\bgold|\bsilver|\bjeweller|\bjewelry|ಚಿನ್ನ|ಬೆಳ್ಳಿ|ಆಭರಣ|ಅಕ್ಕಸಾಲಿಗ/i.test(text)) {
    craftCategory = "goldsmith";
  } else if (/\bwood|\bteak|\bcarpenter|\bdoor|\bcarving|ಮರ|ಬಡಗಿ|ಸಾಗುವಾನಿ/i.test(text)) {
    craftCategory = "carpentry";
  } else if (/\bblacksmith|\biron|\bforge|ಕಮ್ಮಾರ|ಕಬ್ಬಿಣ/i.test(text)) {
    craftCategory = "blacksmith";
  } else if (/\bstone|\bsculpt|ಶಿಲ್ಪ|ಕಲ್ಲು/i.test(text)) {
    craftCategory = "stone-sculpture";
  }

  // 2. Known skills / product names
  const skillsSet = new Set<string>();
  for (const item of KNOWN_ITEMS) {
    if (item.pattern.test(text)) {
      skillsSet.add(item.label);
    }
  }

  // Also capture comma/and-separated items following "including" / "such as"
  const includingMatch = text.match(
    /(?:including|such as|like)\s+([^.!?]+)/i
  );
  if (includingMatch?.[1]) {
    const parts = includingMatch[1]
      .split(/,|\band\b|ಮತ್ತು/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 50);
    for (const part of parts) {
      const alreadyMatched = Array.from(skillsSet).some((existing) =>
        existing.toLowerCase().includes(part.toLowerCase())
      );
      if (!alreadyMatched) {
        skillsSet.add(part);
      }
    }
  }

  // 3. Explicit years of experience (never invent a number for "many years")
  let yearsExperience: number | undefined;
  const expMatch = normalized.match(
    /(\d{1,2})\s*\+?\s*(?:years?|yrs?|varsha|ವರ್ಷ)/i
  );
  if (expMatch?.[1]) {
    const num = Number(expMatch[1]);
    if (num >= 0 && num <= 90) {
      yearsExperience = num;
    }
  }

  // 4. Services offered
  const servicesSet = new Set<string>();
  if (/\btraditional\b|ಪಾರಂಪರಿಕ|ಸಾಂಪ್ರದಾಯಿಕ/i.test(text)) {
    servicesSet.add("traditional");
  }
  if (/\bcustom|bespoke|ಕಸ್ಟಮ್/i.test(text)) {
    servicesSet.add("custom");
  }
  if (/\brepair|restor|ದುರಸ್ತಿ|ನವೀಕರಣ/i.test(text)) {
    servicesSet.add("repair");
  }
  if (/\bmodern|ಆಧುನಿಕ/i.test(text)) {
    servicesSet.add("modern");
  }
  if (/\bmake\b|\bcreate\b|\bcraft\b|ಮಾಡುತ್ತೇನೆ|ತಯಾರಿಸುತ್ತೇನೆ/i.test(text)) {
    servicesSet.add("new_creation");
  }

  // 5. Materials (only when explicitly mentioned)
  const materialsFound: string[] = [];
  for (const m of MATERIAL_PATTERNS) {
    if (m.pattern.test(text)) {
      if (m.label === "Gold (ಚಿನ್ನ)" && materialsFound.some((x) => x.includes("Gold"))) {
        continue;
      }
      materialsFound.push(m.label);
    }
  }

  const skills = Array.from(skillsSet);
  return {
    craftCategory,
    skills,
    servicesOffered: Array.from(servicesSet),
    yearsExperience,
    materials: materialsFound.length > 0 ? materialsFound.join(", ") : undefined,
    productName: skills[0],
    description: text,
  };
}
