"use client";

import Link from "next/link";
import { useState } from "react";
import { LogIn, LayoutDashboard, AlertCircle } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function LoginPage() {
  const { t } = useLanguage();
  const {
    appUser,
    firebaseUser,
    loading,
    firebaseConfigured,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleSignIn = async () => {
    setError("");
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      setError(t.common.errorGeneric);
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

              <div className="flex flex-col sm:flex-row gap-2">
                <Link href="/dashboard" className="flex-1">
                  <Button className="w-full">
                    <LayoutDashboard className="h-4 w-4" />
                    {t.auth.goToDashboard}
                  </Button>
                </Link>
                <Button variant="outline" onClick={() => signOut()}>
                  {t.nav.logout}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Button
                onClick={handleGoogleSignIn}
                disabled={signingIn || !firebaseConfigured}
                size="lg"
                className="w-full"
              >
                <LogIn className="h-5 w-5" />
                {signingIn ? t.auth.signingIn : t.auth.signInWithGoogle}
              </Button>
              <p className="text-center text-xs sm:text-sm text-[#546070]">
                {t.auth.chooseRoleNote}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
