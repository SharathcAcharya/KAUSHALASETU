"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, ArrowLeft, X } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { SmartVoiceAssistant } from "@/components/voice/smart-voice-assistant";

const CRAFT_SLUGS = [
  "goldsmith",
  "carpentry",
  "blacksmith",
  "stone-sculpture",
  "other-traditional",
] as const;

const SERVICE_TYPES = [
  "new_creation",
  "custom",
  "repair",
  "traditional",
  "modern",
  "other",
] as const;

export default function ArtisanRegisterPage() {
  const { t, locale } = useLanguage();
  const {
    appUser,
    firebaseUser,
    firebaseConfigured,
    signInWithGoogle,
    signUpWithEmail,
    getIdToken,
    refreshProfile,
  } = useAuth();
  const router = useRouter();

  const [name, setName] = useState(
    appUser?.displayName || firebaseUser?.displayName || ""
  );
  const [nameKn, setNameKn] = useState("");
  const [email, setEmail] = useState(appUser?.email || firebaseUser?.email || "");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(appUser?.phone || "");
  const [whatsapp, setWhatsapp] = useState("");
  const [location, setLocation] = useState("");
  const [district, setDistrict] = useState("Udupi");
  const [stateName, setStateName] = useState("Karnataka");
  const [yearsExperience, setYearsExperience] = useState(5);
  const [craftCategories, setCraftCategories] = useState<string[]>(["goldsmith"]);
  const [servicesOffered, setServicesOffered] = useState<string[]>([
    "new_creation",
    "custom",
    "repair",
  ]);
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [portfolioPhotos, setPortfolioPhotos] = useState<{ url: string; caption?: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isSignedIn = Boolean(appUser || firebaseUser);

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) {
      if (list.length > 1) setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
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
          setError(
            locale === "en"
              ? "Password must be at least 6 characters."
              : "ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳಿರಬೇಕು."
          );
          setSubmitting(false);
          return;
        }
        await signUpWithEmail(email, password, name);
      }

      const token = await getIdToken();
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
            preferredMethod: whatsapp ? "whatsapp" : phone ? "phone" : "platform",
          },
          availability: "available",
          visibility: "public",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || t.common.errorGeneric);
      } else {
        await refreshProfile();
        router.push("/dashboard/artisan");
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/email-already-in-use") {
        setError(
          locale === "en"
            ? "This email is already registered. Please sign in on the Login page first."
            : "ಈ ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿತವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಆಗಿ."
        );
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

        <CardContent className="space-y-5">
          {!isSignedIn && (
            <div className="space-y-3 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#77746d]">
                {locale === "en"
                  ? "Step 1: Verify with Google (to upload photos immediately) or enter Email & Password below"
                  : "ಹಂತ ೧: ಚಿತ್ರಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು Google ಮೂಲಕ ಪ್ರವೇಶಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ"}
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
            <SmartVoiceAssistant
              onExtract={(extracted) => {
                if (extracted.craftCategory) {
                  setCraftCategories([extracted.craftCategory]);
                }
                if (extracted.skills.length > 0) {
                  setSkillsText(extracted.skills.join(", "));
                }
                if (extracted.servicesOffered.length > 0) {
                  setServicesOffered(extracted.servicesOffered);
                }
                if (extracted.yearsExperience !== undefined) {
                  setYearsExperience(extracted.yearsExperience);
                }
                if (extracted.description) {
                  setBio(extracted.description);
                }
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.nameLabel} *
                </label>
                <Input
                  required
                  value={name || appUser?.displayName || firebaseUser?.displayName || ""}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.nameLabel} (ಕನ್ನಡ)
                </label>
                <Input value={nameKn} onChange={(e) => setNameKn(e.target.value)} />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Email *</label>
                <Input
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
                  <label className="mb-1 block text-sm font-medium">
                    {locale === "en" ? "Password (min 6 characters) *" : "ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರ) *"}
                  </label>
                  <Input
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
                <label className="mb-1 block text-sm font-medium">
                  {t.auth.phoneLabel} *
                </label>
                <Input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.auth.whatsappLabel}
                </label>
                <Input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.locationLabel} *
                </label>
                <Input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.districtLabel} *
                </label>
                <Select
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
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.stateLabel} *
                </label>
                <Input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.experienceLabel} *
                </label>
                <Input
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
              <label className="block text-sm font-medium">
                {t.artisans.filterCategory} *
              </label>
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
              <label className="block text-sm font-medium">
                {t.artisans.servicesOffered} *
              </label>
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
              <label className="mb-1 block text-sm font-medium">
                {t.artisans.skillsLabel} *
              </label>
              <Input
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
              <p className="mt-1 text-xs text-[#77746d]">{t.artisans.skillsHelp}</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t.artisans.bioLabel} *
              </label>
              <Textarea
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            {/* Profile Photograph Upload */}
            <div className="space-y-2 rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-4">
              <label className="block text-sm font-semibold">
                {locale === "en" ? "Profile Photograph" : "ಪ್ರೊಫೈಲ್ ಭಾವಚಿತ್ರ"}
              </label>
              {!isSignedIn ? (
                <p className="text-xs text-[#77746d]">
                  {locale === "en"
                    ? "Sign in with Google above to upload your profile photo now, or add it on your dashboard right after submitting."
                    : "ಈಗಲೇ ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಮೇಲೆ Google ಮೂಲಕ ಪ್ರವೇಶಿಸಿ, ಅಥವಾ ನೋಂದಣಿಯ ನಂತರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಸೇರಿಸಿ."}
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

            {/* Multiple Craftsmanship Portfolio Photos */}
            <div className="space-y-2 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4">
              <label className="block text-sm font-semibold">
                {t.artisans.portfolio} ({portfolioPhotos.length}/20)
              </label>
              {portfolioPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {portfolioPhotos.map((p, idx) => (
                    <div key={idx} className="relative overflow-hidden rounded-sm border border-[#dcd4c4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" className="h-20 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolioPhotos((prev) => prev.filter((_, i) => i !== idx))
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

            {error && (
              <p className="rounded-md bg-[#fbeae9] p-3 text-sm text-[#8a231c]">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting} className="w-full">
              {submitting ? t.common.submitting : t.auth.registerArtisanCta}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
