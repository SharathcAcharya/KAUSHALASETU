"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

export default function DashboardHubPage() {
  const { appUser, firebaseUser, loading, sessionError, refreshProfile, signOut } = useAuth();
  const { t } = useLanguage();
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

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-[#546070]">
        {t.common.loading}
      </div>
    );
  }

  if (!appUser && firebaseUser && sessionError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <p className="text-base text-[#8a231c]">{t.auth.authServiceUnavailable}</p>
        <div className="flex justify-center gap-3">
          <Button onClick={() => void refreshProfile()}>{t.common.retry}</Button>
          <Button variant="outline" onClick={() => void signOut()}>{t.nav.logout}</Button>
        </div>
      </div>
    );
  }

  if (!appUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <p className="text-base text-[#1c2536]">{t.common.authRequired}</p>
        <Link href="/login">
          <Button>{t.nav.login}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center text-[#546070]">
      {t.common.loading}
    </div>
  );
}
