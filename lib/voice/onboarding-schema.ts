export type CraftCategorySlug =
  | "goldsmith"
  | "carpentry"
  | "blacksmith"
  | "stone-sculpture"
  | "other-traditional";

export type ServiceTypeCode =
  | "new_creation"
  | "custom"
  | "repair"
  | "traditional"
  | "modern"
  | "other";

export type PreferredContactMethod = "platform" | "phone" | "whatsapp";

export interface ArtisanOnboardingDraft {
  displayName: string;
  nameKn?: string;
  location: string;
  district: string;
  state: string;
  primaryCraft: CraftCategorySlug | "";
  craftCategories: CraftCategorySlug[];
  skills: string[];
  experienceYears?: number;
  experienceAmbiguous?: number[];
  servicesOffered: ServiceTypeCode[];
  description: string;
  preferredContactMethod: PreferredContactMethod;
  phone?: string;
  whatsapp?: string;
  languagesSpoken: string[];
  profilePhoto?: string;
  portfolioPhotos: { url: string; caption?: string }[];
}

export const ARTISAN_DRAFT_STORAGE_KEY =
  "kaushalasetu_artisan_onboarding_draft_v1";

export function createEmptyOnboardingDraft(): ArtisanOnboardingDraft {
  return {
    displayName: "",
    nameKn: "",
    location: "",
    district: "Udupi",
    state: "Karnataka",
    primaryCraft: "",
    craftCategories: [],
    skills: [],
    experienceYears: undefined,
    experienceAmbiguous: undefined,
    servicesOffered: [],
    description: "",
    preferredContactMethod: "platform",
    phone: "",
    whatsapp: "",
    languagesSpoken: ["kn"],
    profilePhoto: "",
    portfolioPhotos: [],
  };
}

export type MissingFieldKey =
  | "displayName"
  | "location"
  | "craftCategories"
  | "experienceYears"
  | "skills"
  | "servicesOffered"
  | "description";

export function getMissingOnboardingFields(
  draft: ArtisanOnboardingDraft
): MissingFieldKey[] {
  const missing: MissingFieldKey[] = [];
  if (!draft.displayName || draft.displayName.trim().length < 2) {
    missing.push("displayName");
  }
  if (!draft.location || draft.location.trim().length < 2) {
    missing.push("location");
  }
  if (!draft.craftCategories || draft.craftCategories.length === 0) {
    missing.push("craftCategories");
  }
  if (
    draft.experienceYears === undefined ||
    Number.isNaN(draft.experienceYears) ||
    draft.experienceYears < 0
  ) {
    missing.push("experienceYears");
  }
  if (!draft.skills || draft.skills.length === 0) {
    missing.push("skills");
  }
  if (!draft.servicesOffered || draft.servicesOffered.length === 0) {
    missing.push("servicesOffered");
  }
  if (!draft.description || draft.description.trim().length < 10) {
    missing.push("description");
  }
  return missing;
}
