"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogIn, LayoutDashboard, AlertCircle, Mail } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function LoginPage() {
  const { t } = useLanguage();
  const {
    appUser,
    firebaseUser,
    loading,
    sessionError,
    firebaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    resetPassword,
    refreshProfile,
    signOut,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!loading && appUser) {
      if (appUser.role === "artisan" && !appUser.artisanOnboardingCompleted) {
        router.replace("/register/artisan");
      } else {
        router.replace(`/dashboard/${appUser.role}`);
      }
    }
  }, [loading, appUser, router]);

  const handleGoogleSignIn = async () => {
    setError("");
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/popup-blocked") {
        setError(t.auth.popupBlocked);
      } else if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        setError(t.auth.popupClosed);
      } else if (code === "auth/unauthorized-domain") {
        setError(t.auth.unauthorizedDomain);
      } else {
        setError(t.auth.authServiceUnavailable);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSigningIn(true);
    try {
      await signInWithEmail(email, password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        setError(t.auth.invalidCredentials);
      } else {
        setError(t.common.errorGeneric);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Card>
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto">
            <BrandLogo variant="full" className="max-w-[260px] bg-white p-2.5" priority />
          </div>
          <CardTitle className="text-2xl">{t.auth.signInTitle}</CardTitle>
          <CardDescription>{t.auth.signInSubtitle}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {!firebaseConfigured && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#b88428]/40 bg-[#f5ebd6] p-3.5 text-sm text-[#7a5410]">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{t.auth.firebaseNotConfigured}</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#b42318]/30 bg-[#fee4e2] p-3 text-sm text-[#911c13]">
              {error}
            </div>
          )}

          {loading ? (
            <p className="text-center text-sm text-[#546070]">{t.common.loading}</p>
          ) : appUser || firebaseUser ? (
            <div className="space-y-4 rounded-xl border border-[#e2d8c8] bg-[#faf7f2] p-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#546070]">
                  {t.auth.signedInAs}
                </p>
                <p className="text-base font-bold text-[#1c2536]">
                  {appUser?.displayName || firebaseUser?.displayName}
                </p>
                <p className="text-sm text-[#546070]">
                  {appUser?.email || firebaseUser?.email}
                </p>
                {appUser && (
                  <Badge variant="primary" className="mt-1">
                    {t.roles[appUser.role]}
                  </Badge>
                )}
              </div>

              {!appUser && sessionError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#b42318]/30 bg-[#fee4e2] p-3 text-sm text-[#911c13] space-y-2"
                >
                  <p>{t.auth.authServiceUnavailable}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void refreshProfile()}
                  >
                    {t.common.retry}
                  </Button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                {appUser && (
                  <Link href="/dashboard" className="flex-1">
                    <Button className="w-full">
                      <LayoutDashboard className="h-4 w-4" />
                      {t.auth.goToDashboard}
                    </Button>
                  </Link>
                )}
                <Button variant="outline" onClick={() => signOut()}>
                  {t.nav.logout}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleEmailSignIn} className="space-y-3">
                <div>
                  <label htmlFor="login-email" className="mb-1 block text-sm font-medium">
                    {t.auth.emailLabel}
                  </label>
                  <Input
                    id="login-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="mb-1 block text-sm font-medium">
                    {t.auth.passwordLabel}
                  </label>
                  <Input
                    id="login-password"
                    required
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  variant="navy"
                  size="lg"
                  disabled={signingIn || !firebaseConfigured}
                  className="w-full"
                >
                  <Mail className="h-4 w-4" />
                  {signingIn ? t.auth.signingIn : t.nav.login}
                </Button>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      setError("");
                      setResetMsg("");
                      if (!email.trim()) {
                        setError(t.auth.enterEmailFirst);
                        return;
                      }
                      try {
                        await resetPassword(email);
                        setResetMsg(t.auth.resetEmailSent);
                      } catch {
                        setError(t.common.errorGeneric);
                      }
                    }}
                    className="text-xs font-medium text-[#a65e45] hover:underline cursor-pointer"
                  >
                    {t.auth.forgotPassword}
                  </button>
                </div>
                {resetMsg && (
                  <p className="rounded-md bg-[#e7f3ec] p-2.5 text-xs font-medium text-[#225238]">
                    {resetMsg}
                  </p>
                )}
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#dcd4c4]" />
                <span className="mx-3 text-xs uppercase text-[#77746d]">
                  {t.auth.orDivider}
                </span>
                <div className="flex-grow border-t border-[#dcd4c4]" />
              </div>

              <Button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn || !firebaseConfigured}
                size="lg"
                className="w-full"
              >
                <LogIn className="h-5 w-5" />
                {signingIn ? t.auth.signingIn : t.auth.signInWithGoogle}
              </Button>

              <p className="text-center text-xs sm:text-sm text-[#77746d]">
                {t.auth.chooseRoleNote}
              </p>
              <Link href="/register" className="block">
                <Button variant="outline" className="w-full">
                  {t.auth.registerChoiceTitle}
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
