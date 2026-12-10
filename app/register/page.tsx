"use client";

import Link from "next/link";
import { UserRound, Hammer, ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function RegisterChoicePage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="text-center space-y-3">
        <div className="mx-auto flex justify-center">
          <BrandLogo variant="emblem" className="h-14 w-14" priority />
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1f211f]">
          {t.auth.registerChoiceTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#77746d] max-w-xl mx-auto">
          {t.auth.registerChoiceSubtitle}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between border-[#dcd4c4] bg-[#fcfaf5]">
          <CardHeader className="space-y-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-md bg-[#ece6da] text-[#1f211f]">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <CardTitle className="font-editorial text-2xl">
              {t.auth.registerCustomerTitle}
            </CardTitle>
            <CardDescription className="text-sm sm:text-base leading-relaxed">
              {t.auth.registerCustomerDesc}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Link href="/register/customer" className="block">
              <Button variant="navy" size="lg" className="w-full justify-between">
                <span>{t.auth.registerCustomerCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between border-[#a98445]/50 bg-[#f5f1e8]">
          <CardHeader className="space-y-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-md bg-[#a65e45] text-[#fcfaf5]">
              <Hammer className="h-6 w-6" aria-hidden="true" />
            </span>
            <CardTitle className="font-editorial text-2xl">
              {t.auth.registerArtisanTitle}
            </CardTitle>
            <CardDescription className="text-sm sm:text-base leading-relaxed">
              {t.auth.registerArtisanDesc}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Link href="/register/artisan" className="block">
              <Button size="lg" className="w-full justify-between">
                <span>{t.auth.registerArtisanCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <p className="text-center text-sm text-[#77746d]">
        <Link
          href="/login"
          className="font-semibold text-[#1f211f] underline decoration-[#a98445] underline-offset-4 hover:text-[#a65e45]"
        >
          {t.auth.alreadyHaveAccount}
        </Link>
      </p>
    </div>
  );
}
