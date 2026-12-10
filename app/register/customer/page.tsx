"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n";

export default function CustomerRegisterPage() {
  const { t, locale, setLocale } = useLanguage();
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

  const [displayName, setDisplayName] = useState(
    appUser?.displayName || firebaseUser?.displayName || ""
  );
  const [email, setEmail] = useState(appUser?.email || firebaseUser?.email || "");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(appUser?.phone || "");
  const [location, setLocation] = useState(appUser?.location || "");
  const [accountType, setAccountType] = useState<"customer" | "retailer">(
    appUser?.accountType || "customer"
  );
  const [preferredLanguage, setPreferredLanguage] = useState<Locale>(locale);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isSignedIn = Boolean(appUser || firebaseUser);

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
        await signUpWithEmail(email, password, displayName);
      }

      const token = await getIdToken();
      if (!token) {
        setError(t.common.authRequired);
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/auth/register/customer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName:
            displayName || appUser?.displayName || firebaseUser?.displayName || "",
          phone,
          location,
          accountType,
          preferredLanguage,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || t.common.errorGeneric);
      } else {
        setLocale(preferredLanguage);
        await refreshProfile();
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/email-already-in-use") {
        setError(
          locale === "en"
            ? "This email is already registered. Please sign in on the Login page."
            : "ಈ ಇಮೇಲ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿತವಾಗಿದೆ. ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಪುಟದಲ್ಲಿ ಪ್ರವೇಶಿಸಿ."
        );
      } else {
        setError(t.common.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 space-y-5">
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
            {t.auth.registerCustomerTitle}
          </CardTitle>
          <CardDescription>{t.auth.registerCustomerDesc}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {!isSignedIn && (
            <div className="space-y-3 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#77746d]">
                {locale === "en"
                  ? "Quick Sign-Up with Google (or fill email & password below)"
                  : "Google ಮೂಲಕ ತ್ವರಿತ ನೋಂದಣಿ (ಅಥವಾ ಕೆಳಗೆ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ)"}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                {locale === "en" ? "Account Type *" : "ಖಾತೆಯ ವಿಧ *"}
              </label>
              <Select
                value={accountType}
                onChange={(e) =>
                  setAccountType(e.target.value as "customer" | "retailer")
                }
              >
                <option value="customer">
                  {locale === "en" ? "Customer" : "ಗ್ರಾಹಕರು (Customer)"}
                </option>
                <option value="retailer">
                  {locale === "en" ? "Retailer / Business Buyer" : "ಚಿಲ್ಲರೆ ವ್ಯಾಪಾರಿ (Retailer)"}
                </option>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t.enquiries.customerName} *
              </label>
              <Input
                required
                value={displayName || appUser?.displayName || firebaseUser?.displayName || ""}
                onChange={(e) => setDisplayName(e.target.value)}
              />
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

            {!isSignedIn && (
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
                {t.enquiries.preferredLanguage}
              </label>
              <Select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Locale)}
              >
                <option value="kn">{t.languages.kn}</option>
                <option value="en">{t.languages.en}</option>
                <option value="tcy">{t.languages.tcy}</option>
              </Select>
            </div>

            {error && (
              <p className="rounded-md bg-[#fbeae9] p-3 text-sm text-[#8a231c]">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting} className="w-full">
              {submitting ? t.common.submitting : t.auth.registerCustomerCta}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
