"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LogIn,
  ArrowLeft,
  X,
  Mic,
  Keyboard,
  Camera,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { ArtisanOnboardingAssistant } from "@/components/voice/artisan-onboarding-assistant";
import {
  ARTISAN_DRAFT_STORAGE_KEY,
  createEmptyOnboardingDraft,
  type ArtisanOnboardingDraft,
  type CraftCategorySlug,
  type ServiceTypeCode,
} from "@/lib/voice/onboarding-schema";

const CRAFT_SLUGS: CraftCategorySlug[] = [
  "goldsmith",
  "carpentry",
  "blacksmith",
  "stone-sculpture",
  "other-traditional",
];

const SERVICE_TYPES: ServiceTypeCode[] = [
  "new_creation",
  "custom",
  "repair",
  "traditional",
  "modern",
  "other",
];

type EntryMode = "choose" | "voice" | "manual";

export default function ArtisanRegisterPage() {
  const { t, locale } = useLanguage();
  const {
    appUser,
    firebaseUser,
    firebaseConfigured,
    signInWithGoogle,
    signUpWithEmail,
    getIdToken,
    ensureSession,
    refreshProfile,
  } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<EntryMode>("choose");
  const [hasSavedDraft, setHasSavedDraft] = useState(false);

  const [name, setName] = useState("");
  const [nameKn, setNameKn] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [preferredMethod, setPreferredMethod] = useState<
    "platform" | "phone" | "whatsapp"
  >("platform");
  const [location, setLocation] = useState("");
  const [district, setDistrict] = useState("Udupi");
  const [stateName, setStateName] = useState("Karnataka");
  const [yearsExperience, setYearsExperience] = useState(5);
  const [craftCategories, setCraftCategories] = useState<CraftCategorySlug[]>([
    "goldsmith",
  ]);
  const [servicesOffered, setServicesOffered] = useState<ServiceTypeCode[]>([
    "new_creation",
    "custom",
    "repair",
  ]);
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [portfolioPhotos, setPortfolioPhotos] = useState<
    { url: string; caption?: string }[]
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Restore saved incomplete onboarding draft on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ARTISAN_DRAFT_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<ArtisanOnboardingDraft>;
      queueMicrotask(() => {
        if (saved.displayName) setName(saved.displayName);
        if (saved.nameKn) setNameKn(saved.nameKn);
        if (saved.location) setLocation(saved.location);
        if (saved.district) setDistrict(saved.district);
        if (saved.state) setStateName(saved.state);
        if (saved.experienceYears !== undefined) {
          setYearsExperience(saved.experienceYears);
        }
        if (saved.craftCategories && saved.craftCategories.length > 0) {
          setCraftCategories(saved.craftCategories);
        }
        if (saved.servicesOffered && saved.servicesOffered.length > 0) {
          setServicesOffered(saved.servicesOffered);
        }
        if (saved.skills && saved.skills.length > 0) {
          setSkillsText(saved.skills.join(", "));
        }
        if (saved.description) setBio(saved.description);
        if (saved.phone) setPhone(saved.phone);
        if (saved.whatsapp) setWhatsapp(saved.whatsapp);
        if (saved.preferredContactMethod) {
          setPreferredMethod(saved.preferredContactMethod);
        }
        if (saved.profilePhoto) setProfilePhoto(saved.profilePhoto);
        if (saved.portfolioPhotos) setPortfolioPhotos(saved.portfolioPhotos);
        setHasSavedDraft(true);
      });
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Sync authenticated profile identity into blank fields without overwriting user edits
  useEffect(() => {
    const authName = appUser?.displayName || firebaseUser?.displayName || "";
    const authEmail = appUser?.email || firebaseUser?.email || "";
    const authPhone = appUser?.phone || "";
    queueMicrotask(() => {
      if (authName && authName !== "KaushalaSetu User") {
        setName((prev) => prev || authName);
      }
      if (authEmail) setEmail((prev) => prev || authEmail);
      if (authPhone) setPhone((prev) => prev || authPhone);
    });
  }, [appUser, firebaseUser]);

  // Persist incomplete onboarding progress locally
  useEffect(() => {
    const hasContent =
      name.trim().length > 0 ||
      location.trim().length > 0 ||
      skillsText.trim().length > 0 ||
      bio.trim().length > 0;
    if (!hasContent) return;
    try {
      const snapshot: ArtisanOnboardingDraft = {
        displayName: name,
        nameKn,
        location,
        district,
        state: stateName,
        primaryCraft: craftCategories[0] || "",
        craftCategories,
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        experienceYears: yearsExperience,
        servicesOffered,
        description: bio,
        preferredContactMethod: preferredMethod,
        phone,
        whatsapp,
        languagesSpoken: [locale],
        profilePhoto,
        portfolioPhotos,
      };
      window.localStorage.setItem(
        ARTISAN_DRAFT_STORAGE_KEY,
        JSON.stringify(snapshot)
      );
    } catch {
      // Ignore storage errors
    }
  }, [
    name,
    nameKn,
    location,
    district,
    stateName,
    yearsExperience,
    craftCategories,
    servicesOffered,
    skillsText,
    bio,
    preferredMethod,
    phone,
    whatsapp,
    locale,
    profilePhoto,
    portfolioPhotos,
  ]);

  const isSignedIn = Boolean(appUser || firebaseUser);

  const toggleItem = <T extends string>(
    list: T[],
    item: T,
    setter: (v: T[]) => void
  ) => {
    if (list.includes(item)) {
      if (list.length > 1) setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const currentVoiceDraft: ArtisanOnboardingDraft = {
    displayName: name,
    nameKn,
    location,
    district,
    state: stateName,
    primaryCraft: craftCategories[0] || "",
    craftCategories,
    skills: skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    experienceYears: yearsExperience,
    servicesOffered,
    description: bio,
    preferredContactMethod: preferredMethod,
    phone,
    whatsapp,
    languagesSpoken: [locale],
    profilePhoto,
    portfolioPhotos,
  };

  const applyDraftFromVoice = (next: ArtisanOnboardingDraft) => {
    setName(next.displayName);
    if (next.nameKn) setNameKn(next.nameKn);
    setLocation(next.location);
    if (next.district) setDistrict(next.district);
    if (next.craftCategories.length > 0) setCraftCategories(next.craftCategories);
    if (next.experienceYears !== undefined) {
      setYearsExperience(next.experienceYears);
    }
    if (next.skills.length > 0) setSkillsText(next.skills.join(", "));
    if (next.servicesOffered.length > 0) setServicesOffered(next.servicesOffered);
    setBio(next.description);
    setPreferredMethod(next.preferredContactMethod);
    if (next.phone) setPhone(next.phone);
    if (next.whatsapp) setWhatsapp(next.whatsapp);
  };

  const clearDraft = () => {
    const empty = createEmptyOnboardingDraft();
    setName(empty.displayName);
    setNameKn("");
    setLocation("");
    setDistrict("Udupi");
    setYearsExperience(5);
    setCraftCategories(["goldsmith"]);
    setServicesOffered(["new_creation", "custom", "repair"]);
    setSkillsText("");
    setBio("");
    setPhone("");
    setWhatsapp("");
    setPreferredMethod("platform");
    setProfilePhoto("");
    setPortfolioPhotos([]);
    setHasSavedDraft(false);
    try {
      window.localStorage.removeItem(ARTISAN_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    try {
      await signInWithGoogle();
    } catch {
      setError(t.common.errorGeneric);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (!isSignedIn) {
        if (password.length < 6) {
          setError(t.auth.passwordMinHelp);
          setSubmitting(false);
          return;
        }
        const syncedUser = await signUpWithEmail(email, password, name);
        if (!syncedUser) {
          await ensureSession(true);
        }
      }

      let token = await getIdToken();
      if (!token) {
        const synced = await ensureSession(true);
        token = synced?.token ?? null;
      }
      if (!token) {
        setError(t.common.authRequired);
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/artisans", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name || appUser?.displayName || firebaseUser?.displayName || "",
          nameKn: nameKn || undefined,
          profilePhoto: profilePhoto || "",
          location,
          district,
          state: stateName,
          preferredLanguage: locale,
          yearsExperience: Number(yearsExperience),
          craftCategories,
          servicesOffered,
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          bio,
          portfolioPhotos,
          contactPreferences: {
            phone: phone || undefined,
            whatsapp: whatsapp || undefined,
            preferredMethod,
          },
          availability: "available",
          visibility: "public",
          confirmBecomeArtisan: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || t.common.errorGeneric);
      } else {
        try {
          window.localStorage.removeItem(ARTISAN_DRAFT_STORAGE_KEY);
        } catch {
          // Ignore
        }
        await refreshProfile();
        router.push("/dashboard/artisan");
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/email-already-in-use") {
        setError(t.auth.emailInUse);
      } else {
        setError(t.common.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <Link
        href="/register"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a65e45] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.common.back}
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="font-editorial text-2xl">
            {t.auth.registerArtisanTitle}
          </CardTitle>
          <CardDescription>{t.auth.registerArtisanDesc}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {hasSavedDraft && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#a98445]/50 bg-[#f2ead8] p-3.5 text-sm text-[#7a5d27]">
              <span>{t.voice.resumeDraftNotice}</span>
              <Button type="button" size="sm" variant="outline" onClick={clearDraft}>
                <RotateCcw className="h-3.5 w-3.5" />
                {t.voice.discardDraft}
              </Button>
            </div>
          )}

          {/* Mode Selection: 1. Voice Registration (Primary) vs 2. Manual Registration */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[#1f211f]">
              {t.voice.modeChoiceTitle}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("voice")}
                className={`flex flex-col items-start gap-2 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  mode === "voice"
                    ? "border-[#a65e45] bg-[#f5f1e8] ring-2 ring-[#a65e45]/30"
                    : "border-[#a98445]/60 bg-[#fcfaf5] hover:border-[#a65e45]"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#a65e45] text-[#fcfaf5]">
                  <Mic className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-editorial text-xl font-semibold text-[#1f211f]">
                  {t.voice.modeVoiceTitle}
                </span>
                <span className="text-xs sm:text-sm text-[#77746d]">
                  {t.voice.modeVoiceDesc}
                </span>
                <span className="mt-1 text-xs font-semibold text-[#a65e45]">
                  {t.voice.modeVoiceCta} →
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMode("manual")}
                className={`flex flex-col items-start gap-2 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  mode === "manual"
                    ? "border-[#1f211f] bg-[#f5f1e8] ring-2 ring-[#1f211f]/20"
                    : "border-[#dcd4c4] bg-[#fcfaf5] hover:border-[#1f211f]"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1f211f] text-[#fcfaf5]">
                  <Keyboard className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-editorial text-xl font-semibold text-[#1f211f]">
                  {t.voice.modeManualTitle}
                </span>
                <span className="text-xs sm:text-sm text-[#77746d]">
                  {t.voice.modeManualDesc}
                </span>
                <span className="mt-1 text-xs font-semibold text-[#1f211f]">
                  {t.voice.modeManualCta} →
                </span>
              </button>
            </div>
          </div>

          {/* Guided Conversational Voice Assistant */}
          {mode === "voice" && (
            <ArtisanOnboardingAssistant
              draft={currentVoiceDraft}
              onUpdateDraft={applyDraftFromVoice}
              onFinishToReview={() => setMode("manual")}
              onSwitchToManual={() => setMode("manual")}
            />
          )}

          {/* Review, Edit, Account Verification & Photo Upload Form (Always available in manual mode or after voice review) */}
          {mode !== "voice" && (
            <div className="space-y-5">
              {!isSignedIn && (
                <div className="space-y-3 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#77746d]">
                    {t.auth.googleOrEmailArtisan}
                  </p>
                  <Button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={!firebaseConfigured}
                    variant="outline"
                    className="w-full"
                  >
                    <LogIn className="h-4 w-4" />
                    {t.auth.signInWithGoogle}
                  </Button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="art-name" className="mb-1 block text-sm font-medium">
                      {t.artisans.nameLabel} *
                    </label>
                    <Input
                      id="art-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-name-kn" className="mb-1 block text-sm font-medium">
                      {t.artisans.nameLabel} (ಕನ್ನಡ)
                    </label>
                    <Input
                      id="art-name-kn"
                      value={nameKn}
                      onChange={(e) => setNameKn(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="art-email" className="mb-1 block text-sm font-medium">
                      {t.auth.emailLabel}
                    </label>
                    <Input
                      id="art-email"
                      required
                      type="email"
                      disabled={isSignedIn}
                      value={isSignedIn ? appUser?.email || firebaseUser?.email || "" : email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={isSignedIn ? "bg-[#ece6da]/60" : ""}
                    />
                  </div>

                  {!isSignedIn ? (
                    <div>
                      <label htmlFor="art-password" className="mb-1 block text-sm font-medium">
                        {t.auth.passwordMinHelp}
                      </label>
                      <Input
                        id="art-password"
                        required
                        type="password"
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div />
                  )}

                  <div>
                    <label htmlFor="art-phone" className="mb-1 block text-sm font-medium">
                      {t.auth.phoneLabel} *
                    </label>
                    <Input
                      id="art-phone"
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-whatsapp" className="mb-1 block text-sm font-medium">
                      {t.auth.whatsappLabel}
                    </label>
                    <Input
                      id="art-whatsapp"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-contact-pref" className="mb-1 block text-sm font-medium">
                      {t.artisans.contactPref}
                    </label>
                    <Select
                      id="art-contact-pref"
                      value={preferredMethod}
                      onChange={(e) =>
                        setPreferredMethod(
                          e.target.value as "platform" | "phone" | "whatsapp"
                        )
                      }
                    >
                      <option value="platform">{t.common.privateBadge} (Platform)</option>
                      <option value="phone">{t.auth.phoneLabel}</option>
                      <option value="whatsapp">WhatsApp</option>
                    </Select>
                  </div>
                  <div>
                    <label htmlFor="art-location" className="mb-1 block text-sm font-medium">
                      {t.artisans.locationLabel} *
                    </label>
                    <Input
                      id="art-location"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-district" className="mb-1 block text-sm font-medium">
                      {t.artisans.districtLabel} *
                    </label>
                    <Select
                      id="art-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                    >
                      <option value="Udupi">Udupi / ಉಡುಪಿ</option>
                      <option value="Dakshina Kannada">Dakshina Kannada / ದಕ್ಷಿಣ ಕನ್ನಡ</option>
                      <option value="Uttara Kannada">Uttara Kannada / ಉತ್ತರ ಕನ್ನಡ</option>
                      <option value="Other">Other / ಇತರ</option>
                    </Select>
                  </div>
                  <div>
                    <label htmlFor="art-state" className="mb-1 block text-sm font-medium">
                      {t.artisans.stateLabel} *
                    </label>
                    <Input
                      id="art-state"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="art-exp" className="mb-1 block text-sm font-medium">
                      {t.artisans.experienceLabel} *
                    </label>
                    <Input
                      id="art-exp"
                      type="number"
                      min={0}
                      max={90}
                      required
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-medium">
                    {t.artisans.filterCategory} *
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CRAFT_SLUGS.map((slug) => {
                      const active = craftCategories.includes(slug);
                      const labelMap: Record<string, string> = {
                        goldsmith: t.crafts.goldsmith,
                        carpentry: t.crafts.carpentry,
                        blacksmith: t.crafts.blacksmith,
                        "stone-sculpture": t.crafts.stoneSculpture,
                        "other-traditional": t.crafts.otherTraditional,
                      };
                      return (
                        <button
                          key={slug}
                          type="button"
                          onClick={() =>
                            toggleItem(craftCategories, slug, setCraftCategories)
                          }
                          className={`min-h-10 rounded-md border px-3 py-1.5 text-sm font-medium cursor-pointer ${
                            active
                              ? "border-[#a65e45] bg-[#a65e45] text-[#fcfaf5]"
                              : "border-[#dcd4c4] bg-[#f5f1e8] text-[#1f211f]"
                          }`}
                        >
                          {labelMap[slug]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-medium">
                    {t.artisans.servicesOffered} *
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_TYPES.map((srv) => {
                      const active = servicesOffered.includes(srv);
                      return (
                        <button
                          key={srv}
                          type="button"
                          onClick={() =>
                            toggleItem(servicesOffered, srv, setServicesOffered)
                          }
                          className={`min-h-10 rounded-md border px-3 py-1.5 text-sm font-medium cursor-pointer ${
                            active
                              ? "border-[#1f211f] bg-[#1f211f] text-[#fcfaf5]"
                              : "border-[#dcd4c4] bg-[#f5f1e8] text-[#1f211f]"
                          }`}
                        >
                          {t.services[srv]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="art-skills" className="mb-1 block text-sm font-medium">
                    {t.artisans.skillsLabel} *
                  </label>
                  <Input
                    id="art-skills"
                    required
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-[#77746d]">{t.artisans.skillsHelp}</p>
                </div>

                <div>
                  <label htmlFor="art-bio" className="mb-1 block text-sm font-medium">
                    {t.artisans.bioLabel} *
                  </label>
                  <Textarea
                    id="art-bio"
                    required
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                {/* Guided Photograph Upload Section (Separate, Simple, Manual Step) */}
                <div className="space-y-4 rounded-xl border border-[#dcd4c4] bg-[#f5f1e8] p-4 sm:p-5">
                  <div className="flex items-start gap-2.5">
                    <Camera className="h-5 w-5 text-[#a65e45] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#1f211f]">
                        {t.voice.photoGuideTitle}
                      </p>
                      <p className="text-xs text-[#77746d]">
                        {t.voice.photoGuideDesc}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-4">
                    <span className="block text-sm font-semibold">
                      {t.artisans.profilePhotoLabel}
                    </span>
                    {!isSignedIn ? (
                      <p className="text-xs text-[#77746d]">
                        {t.artisans.profilePhotoAuthHint}
                      </p>
                    ) : (
                      <CloudinaryImageUpload
                        folder="profiles"
                        currentUrl={profilePhoto}
                        onUploaded={setProfilePhoto}
                        onClear={() => setProfilePhoto("")}
                      />
                    )}
                  </div>

                  <div className="space-y-2 rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-4">
                    <span className="block text-sm font-semibold">
                      {t.artisans.portfolio} ({portfolioPhotos.length}/20)
                    </span>
                    {portfolioPhotos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {portfolioPhotos.map((p, idx) => (
                          <div
                            key={idx}
                            className="relative overflow-hidden rounded-sm border border-[#dcd4c4]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.url}
                              alt={`${t.artisans.portfolio} ${idx + 1}`}
                              className="h-20 w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPortfolioPhotos((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#a82c24] text-white cursor-pointer"
                              aria-label={t.common.removeImage}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {isSignedIn && (
                      <CloudinaryImageUpload
                        folder="portfolios"
                        multiple
                        onUploaded={(url) =>
                          setPortfolioPhotos((prev) => [...prev, { url }])
                        }
                      />
                    )}
                  </div>
                </div>

                {/* Profile Preview & Public Consent before Submission */}
                <div className="rounded-xl border border-[#a98445]/40 bg-[#f2ead8]/45 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1f211f]">
                      {t.artisans.profilePreviewTitle}
                    </p>
                    <span className="text-xs font-medium text-[#7a5d27]">
                      {yearsExperience} {t.artisans.yearsShort} · {portfolioPhotos.length} {t.artisans.photosShort}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-[#1f211f] space-y-1">
                    <p className="font-semibold">
                      {name || t.artisans.nameLabel}
                      {nameKn ? ` (${nameKn})` : ""}
                    </p>
                    <p className="text-[#77746d]">
                      {location || t.artisans.locationLabel}, {district} · {t.artisans.contactPref}:{" "}
                      {preferredMethod}
                    </p>
                  </div>
                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#1f211f] cursor-pointer pt-1 border-t border-[#dcd4c4]">
                    <input
                      type="checkbox"
                      required
                      defaultChecked
                      className="mt-0.5 h-4 w-4 accent-[#a65e45]"
                    />
                    <span>{t.artisans.contactConsentLabel}</span>
                  </label>
                </div>

                {error && (
                  <p className="rounded-md bg-[#fbeae9] p-3 text-sm text-[#8a231c]">
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" disabled={submitting} className="w-full">
                  {submitting ? t.common.submitting : t.voice.confirmAndSubmit}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
