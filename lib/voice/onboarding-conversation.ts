import type { Locale } from "@/lib/i18n";
import type { OnboardingStepId } from "./artisan-field-extractor";
import type { CraftCategorySlug } from "./onboarding-schema";

export interface OnboardingQuestion {
  id: OnboardingStepId;
  questionKn: string;
  questionEn: string;
  helperKn: string;
  helperEn: string;
  quickHintsKn?: string[];
  quickHintsEn?: string[];
}

export const ONBOARDING_STEP_ORDER: OnboardingStepId[] = [
  "name",
  "location",
  "craft",
  "experience",
  "skills",
  "services",
  "description",
  "contact",
];

function getCraftAdaptedSkillsPrompt(
  primaryCraft: CraftCategorySlug | "",
  locale: Locale
): { question: string; helper: string; hints: string[] } {
  if (primaryCraft === "goldsmith") {
    return locale === "en"
      ? {
          question: "What types of gold or silver work do you do?",
          helper:
            "For example: gold jewellery making, silver pooja articles, repairs, traditional ornaments, Mallige Sara, Karimani, custom work.",
          hints: ["Mallige Sara", "Karimani", "Jewellery Repair", "Silver Pooja Items"],
        }
      : {
          question: "ನೀವು ಯಾವ ರೀತಿಯ ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೀರಿ?",
          helper:
            "ಉದಾಹರಣೆ: ಚಿನ್ನಾಭರಣ ತಯಾರಿಕೆ, ಬೆಳ್ಳಿ ಪೂಜಾ ಸಾಮಗ್ರಿ, ದುರಸ್ತಿ, ಮಲ್ಲಿಗೆ ಸರ, ಕರಿಮಣಿ, ಕಾಸುತಾಳಿ, ಕಸ್ಟಮ್ ಆಭರಣ.",
          hints: ["ಚಿನ್ನಾಭರಣ ತಯಾರಿಕೆ", "ಬೆಳ್ಳಿ ಪೂಜಾ ಸಾಮಗ್ರಿ", "ಆಭರಣ ದುರಸ್ತಿ", "ಮಲ್ಲಿಗೆ ಸರ, ಕರಿಮಣಿ"],
        };
  }

  if (primaryCraft === "carpentry") {
    return locale === "en"
      ? {
          question: "What types of woodwork or carpentry do you do?",
          helper:
            "For example: house doors and windows, custom furniture, traditional wood carving, artistic design, installation, repairs.",
          hints: ["Doors & Windows", "Wood Carving", "Custom Furniture", "Installation & Repair"],
        }
      : {
          question: "ನೀವು ಯಾವ ರೀತಿಯ ಮರದ ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೀರಿ?",
          helper:
            "ಉದಾಹರಣೆ: ಮನೆಯ ಬಾಗಿಲು ಮತ್ತು ಕಿಟಕಿ, ಕಸ್ಟಮ್ ಪೀಠೋಪಕರಣ, ಪಾರಂಪರಿಕ ಕೆತ್ತನೆ, ಕಲಾತ್ಮಕ ವಿನ್ಯಾಸ, ಜೋಡಣೆ ಮತ್ತು ದುರಸ್ತಿ.",
          hints: ["ಮನೆಯ ಬಾಗಿಲು ಮತ್ತು ಕಿಟಕಿ", "ಪಾರಂಪರಿಕ ಮರದ ಕೆತ್ತನೆ", "ಕಸ್ಟಮ್ ಪೀಠೋಪಕರಣ", "ದುರಸ್ತಿ ಮತ್ತು ಜೋಡಣೆ"],
        };
  }

  if (primaryCraft === "blacksmith") {
    return locale === "en"
      ? {
          question: "What types of blacksmithing or metalwork do you do?",
          helper:
            "For example: agricultural tools, traditional kitchenware, ironwork, brass or copper craft, repairs.",
          hints: ["Agricultural Tools", "Ironwork", "Brass & Copper Craft", "Tool Sharpening & Repair"],
        }
      : {
          question: "ನೀವು ಯಾವ ರೀತಿಯ ಕಮ್ಮಾರ ಅಥವಾ ಲೋಹದ ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೀರಿ?",
          helper:
            "ಉದಾಹರಣೆ: ಕೃಷಿ ಉಪಕರಣಗಳು, ಅಡುಗೆ ಸಲಕರಣೆ, ಕಬ್ಬಿಣದ ಕೆಲಸ, ತಾಮ್ರ-ಹಿತ್ತಾಳೆ ಕೆಲಸ, ದುರಸ್ತಿ.",
          hints: ["ಕೃಷಿ ಉಪಕರಣಗಳು", "ಕಬ್ಬಿಣದ ಗ್ರಿಲ್/ಕೆಲಸ", "ತಾಮ್ರ ಮತ್ತು ಹಿತ್ತಾಳೆ", "ಉಪಕರಣಗಳ ದುರಸ್ತಿ"],
        };
  }

  if (primaryCraft === "stone-sculpture") {
    return locale === "en"
      ? {
          question: "What types of stone carving or sculpture work do you do?",
          helper:
            "For example: tulasi katte, stone lamps, temple idols, restoration, custom stonework.",
          hints: ["Tulasi Katte", "Stone Lamps", "Temple Carving", "Restoration"],
        }
      : {
          question: "ನೀವು ಯಾವ ರೀತಿಯ ಶಿಲ್ಪಕಲೆ ಅಥವಾ ಕಲ್ಲಿನ ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೀರಿ?",
          helper:
            "ಉದಾಹರಣೆ: ತುಳಸಿ ಕಟ್ಟೆ, ದೀಪಸ್ತಂಭ, ದೇವಸ್ಥಾನದ ಶಿಲ್ಪ, ನವೀಕರಣ, ಕಸ್ಟಮ್ ಕಲ್ಲು ಕೆತ್ತನೆ.",
          hints: ["ತುಳಸಿ ಕಟ್ಟೆ", "ದೀಪಸ್ತಂಭ", "ದೇವಸ್ಥಾನದ ಶಿಲ್ಪ", "ಕಲ್ಲು ಕೆತ್ತನೆ ನವೀಕರಣ"],
        };
  }

  return locale === "en"
    ? {
        question: "What types of craft work and skills do you offer?",
        helper:
          "List any traditional or modern craft skills, repairs, or custom creations you make.",
        hints: ["Traditional Craft", "Custom Work", "Repair & Restoration"],
      }
    : {
        question: "ನೀವು ಯಾವ ರೀತಿಯ ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೀರಿ?",
        helper:
          "ನಿಮ್ಮ ಎಲ್ಲಾ ಕೌಶಲ್ಯಗಳು, ದುರಸ್ತಿ ಕೆಲಸ ಅಥವಾ ವಿಶೇಷ ಕಲಾಕೃತಿಗಳನ್ನು ತಿಳಿಸಿ.",
        hints: ["ಪಾರಂಪರಿಕ ಕಲೆ", "ಕಸ್ಟಮ್ ಕೆಲಸ", "ದುರಸ್ತಿ ಮತ್ತು ನವೀಕರಣ"],
      };
}

export function getOnboardingQuestion(
  step: OnboardingStepId,
  primaryCraft: CraftCategorySlug | "",
  locale: Locale
): OnboardingQuestion {
  const adapted = getCraftAdaptedSkillsPrompt(primaryCraft, locale);

  const map: Record<OnboardingStepId, OnboardingQuestion> = {
    name: {
      id: "name",
      questionKn: "ನಿಮ್ಮ ಹೆಸರು ಏನು?",
      questionEn: "What is your name?",
      helperKn: "ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು ಅಥವಾ ಕಾರ್ಯಾಗಾರದ ಹೆಸರನ್ನು ಹೇಳಿ.",
      helperEn: "Speak your full name or workshop name.",
    },
    location: {
      id: "location",
      questionKn: "ನೀವು ಯಾವ ಊರಿನಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ ಅಥವಾ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?",
      questionEn: "Which town or village do you live or work in?",
      helperKn: "ಉದಾಹರಣೆ: ಉಡುಪಿ, ಕುಂದಾಪುರ, ಮೂಡುಬಿದಿರೆ, ಮಂಗಳೂರು, ಕಾರ್ಕಳ.",
      helperEn: "For example: Udupi, Kundapura, Moodabidri, Mangaluru, Karkala.",
    },
    craft: {
      id: "craft",
      questionKn: "ನೀವು ಯಾವ ರೀತಿಯ ಕರಕುಶಲ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?",
      questionEn: "What type of craft work do you do?",
      helperKn: "ಉದಾಹರಣೆ: ಚಿನ್ನ ಮತ್ತು ಬೆಳ್ಳಿ (ಅಕ್ಕಸಾಲಿಗ), ಮರದ ಕೆಲಸ (ಬಡಗಿ), ಕಮ್ಮಾರ, ಶಿಲ್ಪಕಲೆ.",
      helperEn: "For example: Goldsmith/Silversmith, Woodcraft/Carpentry, Blacksmith, Stone Sculpture.",
      quickHintsKn: ["ಅಕ್ಕಸಾಲಿಗ (ಚಿನ್ನ-ಬೆಳ್ಳಿ)", "ಬಡಗಿ / ಮರದ ಕೆತ್ತನೆ", "ಕಮ್ಮಾರ", "ಶಿಲ್ಪಕಲೆ"],
      quickHintsEn: ["Goldsmith & Silver", "Carpentry & Woodcraft", "Blacksmith", "Stone Sculpture"],
    },
    experience: {
      id: "experience",
      questionKn: "ಈ ಕೆಲಸದಲ್ಲಿ ನಿಮಗೆ ಎಷ್ಟು ವರ್ಷಗಳ ಅನುಭವವಿದೆ?",
      questionEn: "How many years of experience do you have in this craft?",
      helperKn: "ದಯವಿಟ್ಟು ನಿಖರ ವರ್ಷಗಳ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ (ಉದಾ: 15 ವರ್ಷ).",
      helperEn: "Please state the number of years (for example: 15 years).",
    },
    skills: {
      id: "skills",
      questionKn: adapted.question,
      questionEn: adapted.question,
      helperKn: adapted.helper,
      helperEn: adapted.helper,
      quickHintsKn: locale === "en" ? undefined : adapted.hints,
      quickHintsEn: locale === "en" ? adapted.hints : undefined,
    },
    services: {
      id: "services",
      questionKn: "ನೀವು ಯಾವ ರೀತಿಯ ಕಸ್ಟಮ್ ಆರ್ಡರ್‌ಗಳನ್ನು ಸ್ವೀಕರಿಸುತ್ತೀರಿ?",
      questionEn: "What kind of custom orders or services do you accept?",
      helperKn: "ಉದಾಹರಣೆ: ಹೊಸ ತಯಾರಿಕೆ, ಗ್ರಾಹಕರ ವಿನ್ಯಾಸದಂತೆ ಕಸ್ಟಮ್ ಕೆಲಸ, ಹಳೆಯ ವಸ್ತುಗಳ ದುರಸ್ತಿ.",
      helperEn: "For example: New creation, bespoke custom orders, traditional or modern designs, repair.",
      quickHintsKn: ["ಹೊಸ ತಯಾರಿಕೆ", "ಕಸ್ಟಮ್ ವಿನ್ಯಾಸ", "ದುರಸ್ತಿ ಸೇವೆ", "ಪಾರಂಪರಿಕ ವಿನ್ಯಾಸ"],
      quickHintsEn: ["New Creation", "Custom Work", "Repair", "Traditional Designs"],
    },
    description: {
      id: "description",
      questionKn: "ನಿಮ್ಮ ಕೆಲಸದ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು ವಿವರಿಸಬಹುದೇ?",
      questionEn: "Could you share a few more details about your work?",
      helperKn: "ನಿಮ್ಮ ವಿಶೇಷತೆ, ಗುಣಮಟ್ಟ ಮತ್ತು ಗ್ರಾಹಕರು ಏಕೆ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಬಹುದು ಎಂಬುದನ್ನು ತಿಳಿಸಿ.",
      helperEn: "Mention your craft approach, experience, or anything customers should know.",
    },
    contact: {
      id: "contact",
      questionKn: "ನಿಮ್ಮ ಗ್ರಾಹಕರು ನಿಮ್ಮನ್ನು ಯಾವ ವಿಧಾನದಲ್ಲಿ ಸಂಪರ್ಕಿಸಬೇಕು?",
      questionEn: "How should customers contact you?",
      helperKn: "ಫೋನ್ ಸಂಖ್ಯೆ, WhatsApp ಸಂಖ್ಯೆ ಅಥವಾ ಕೌಶಲಸೇತು ವೇದಿಕೆಯ ಮೂಲಕ — ನಿಮ್ಮ ಆಯ್ಕೆ ತಿಳಿಸಿ.",
      helperEn: "Say phone call, WhatsApp, or platform messages (plus optional phone number).",
      quickHintsKn: ["ವೇದಿಕೆ (Platform)", "ಫೋನ್ ಕರೆ", "WhatsApp"],
      quickHintsEn: ["Platform only", "Phone call", "WhatsApp"],
    },
  };

  return map[step];
}
