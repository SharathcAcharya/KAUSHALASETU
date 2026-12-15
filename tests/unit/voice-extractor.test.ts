import { describe, expect, it } from "vitest";
import {
  applyStepAnswerToDraft,
  extractContactFromSpeech,
  extractCraftCategoriesFromSpeech,
  extractExperienceFromSpeech,
  extractLocationFromSpeech,
  extractNameFromSpeech,
  extractSkillsListFromSpeech,
} from "@/lib/voice/artisan-field-extractor";
import {
  createEmptyOnboardingDraft,
  getMissingOnboardingFields,
} from "@/lib/voice/onboarding-schema";
import { getOnboardingQuestion } from "@/lib/voice/onboarding-conversation";
import { WebSpeechProvider } from "@/lib/voice/speech-provider";

describe("Kannada & English voice extraction", () => {
  it("extracts artisan name politely without trailing fillers", () => {
    expect(extractNameFromSpeech("ನನ್ನ ಹೆಸರು ರಾಘವೇಂದ್ರ ಆಚಾರ್ಯ")).toBe("ರಾಘವೇಂದ್ರ ಆಚಾರ್ಯ");
    expect(extractNameFromSpeech("My name is Narayana Shetty.")).toBe("Narayana Shetty");
  });

  it("maps Coastal Karnataka towns to districts without guessing unknown places", () => {
    expect(extractLocationFromSpeech("ನಾನು ಉಡುಪಿ ನಗರದಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೇನೆ")).toEqual({
      location: "ಉಡುಪಿ ನಗರದಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೇನೆ",
      district: "Udupi",
    });
    expect(extractLocationFromSpeech("ಮೂಡುಬಿದಿರೆ")).toEqual({
      location: "ಮೂಡುಬಿದಿರೆ",
      district: "Dakshina Kannada",
    });
    expect(extractLocationFromSpeech("Mysuru").district).toBeUndefined();
  });

  it("extracts Kannada digits and words for experience years, never inventing vague counts", () => {
    expect(extractExperienceFromSpeech("೧೫ ವರ್ಷ")).toEqual({ years: 15 });
    expect(extractExperienceFromSpeech("ಹದಿನೈದು ವರ್ಷಗಳ ಅನುಭವ")).toEqual({ years: 15 });
    expect(extractExperienceFromSpeech("ಬಹಳ ವರ್ಷಗಳಿಂದ ಮಾಡುತ್ತಿದ್ದೇನೆ")).toEqual({});
  });

  it("flags ambiguous multiple year numbers for confirmation instead of guessing", () => {
    const res = extractExperienceFromSpeech("10 ಅಥವಾ 20 ವರ್ಷ ಇರಬಹುದು");
    expect(res.years).toBeUndefined();
    expect(res.ambiguousCandidates).toEqual([10, 20]);

    const draft = createEmptyOnboardingDraft();
    const step = applyStepAnswerToDraft("experience", "10 ಅಥವಾ 20 ವರ್ಷ", draft);
    expect(step.understood).toBe(false);
    expect(step.nextDraft.experienceYears).toBeUndefined();
    expect(step.nextDraft.experienceAmbiguous).toEqual([10, 20]);
  });

  it("extracts craft categories and multi-skill lists cleanly", () => {
    expect(extractCraftCategoriesFromSpeech("ನಾನು ಚಿನ್ನ ಮತ್ತು ಬೆಳ್ಳಿ ಆಭರಣ ಮಾಡುತ್ತೇನೆ")).toContain(
      "goldsmith"
    );
    expect(extractCraftCategoriesFromSpeech("ಮರದ ಬಾಗಿಲು ಮತ್ತು ಕೆತ್ತನೆ")).toContain("carpentry");
    const skills = extractSkillsListFromSpeech(
      "ಮಲ್ಲಿಗೆ ಸರ, ಕರಿಮಣಿ ಮತ್ತು ಬೆಳ್ಳಿ ಪೂಜಾ ಸಾಮಗ್ರಿ"
    );
    expect(skills.length).toBeGreaterThanOrEqual(3);
    expect(skills.some((s) => s.includes("Mallige Sara"))).toBe(true);
    expect(skills.some((s) => s.includes("Karimani"))).toBe(true);
  });

  it("extracts preferred contact channel and phone number only when explicitly stated", () => {
    const wa = extractContactFromSpeech("WhatsApp 9876543210");
    expect(wa.preferredContactMethod).toBe("whatsapp");
    expect(wa.whatsapp).toBe("9876543210");

    const plat = extractContactFromSpeech("ವೆಬ್‌ಸೈಟ್ ವೇದಿಕೆ ಮೂಲಕ");
    expect(plat.preferredContactMethod).toBe("platform");
    expect(plat.phone).toBeUndefined();
  });

  it("adapts follow-up questions by selected craft and detects missing fields", () => {
    const goldQ = getOnboardingQuestion("skills", "goldsmith", "kn");
    const woodQ = getOnboardingQuestion("skills", "carpentry", "kn");
    expect(goldQ.helperKn).toContain("ಚಿನ್ನಾಭರಣ");
    expect(woodQ.questionKn).toContain("ಮರದ");
    expect(woodQ.helperKn).toContain("ಬಾಗಿಲು");

    const draft = createEmptyOnboardingDraft();
    expect(getMissingOnboardingFields(draft)).toEqual([
      "displayName",
      "location",
      "craftCategories",
      "experienceYears",
      "skills",
      "servicesOffered",
      "description",
    ]);
  });

  it("handles unsupported SpeechRecognition cleanly in jsdom without throwing", () => {
    const provider = new WebSpeechProvider();
    expect(provider.isSupported()).toBe(false);
    let errCode = "";
    const ok = provider.start("kn-IN", { onError: (c) => (errCode = c) });
    expect(ok).toBe(false);
    expect(errCode).toBe("unsupported");
  });
});
