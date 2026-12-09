"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/language-provider";
import { LanguageSelector } from "./language-selector";
import { BrandLogo } from "@/components/brand/brand-logo";

export function Footer() {
  const { t, locale } = useLanguage();

  return (
    <footer className="mt-auto border-t border-[#e2d8c8] bg-[#f2ece1]/70">
      <div className="heritage-divider" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5 max-w-xl">
            <BrandLogo variant="emblem" />
            <div className="space-y-1">
              <p className="text-lg font-bold text-[#1c2536]">{t.meta.siteName}</p>
              <p className="text-sm text-[#546070]">{t.meta.tagline}</p>
              {locale === "tcy" && (
                <p className="text-xs text-[#9e4f28] font-medium">
                  {t.languages.tuluNote}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#1c2536]">
            <Link href="/artisans" className="hover:text-[#9e4f28]">
              {t.nav.artisans}
            </Link>
            <Link href="/heritage" className="hover:text-[#9e4f28]">
              {t.nav.heritage}
            </Link>
            <Link href="/enquiries/new" className="hover:text-[#9e4f28]">
              {t.nav.newEnquiry}
            </Link>
            <LanguageSelector compact />
          </div>
        </div>
      </div>
    </footer>
  );
}
