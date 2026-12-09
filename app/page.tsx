"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Search,
  Gem,
  Hammer,
  Anvil,
  Landmark,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArtisanCard, type ArtisanSummary } from "@/components/artisans/artisan-card";
import { BrandLogo } from "@/components/brand/brand-logo";

interface CategoryItem {
  slug: string;
  nameKn: string;
  nameEn: string;
  nameTcy?: string;
  descriptionKn: string;
  descriptionEn: string;
  icon: string;
}

interface HeritageSummary {
  _id: string;
  designCode: string;
  title: string;
  titleKn?: string;
  craftCategory: string;
  description: string;
  approximateYear?: string;
  isSample?: boolean;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Gem,
  Hammer,
  Anvil,
  Landmark,
  Sparkles,
};

export default function HomePage() {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [artisans, setArtisans] = useState<ArtisanSummary[]>([]);
  const [heritage, setHeritage] = useState<HeritageSummary[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/categories").then((r) => r.json()).catch(() => null),
      fetch("/api/artisans?limit=4").then((r) => r.json()).catch(() => null),
      fetch("/api/heritage?limit=3").then((r) => r.json()).catch(() => null),
    ]).then(([catRes, artRes, herRes]) => {
      if (catRes?.ok && Array.isArray(catRes.data?.categories)) {
        setCategories(catRes.data.categories);
      }
      if (artRes?.ok && Array.isArray(artRes.data?.artisans)) {
        setArtisans(artRes.data.artisans);
      }
      if (herRes?.ok && Array.isArray(herRes.data?.designs)) {
        setHeritage(herRes.data.designs);
      }
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/artisans?q=${encodeURIComponent(q)}` : "/artisans");
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="heritage-border-pattern border-b border-[#e2d8c8] bg-[#faf7f2]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-18">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="primary" className="px-3 py-1 text-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.home.heroBadge}
              </Badge>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#1c2536] leading-tight">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#546070] leading-relaxed">
                {t.home.heroSubtitle}
              </p>

              {/* Quick Search */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2.5 pt-2"
                role="search"
                aria-label={t.home.searchHeading}
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#546070]"
                    aria-hidden="true"
                  />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.common.searchPlaceholder}
                    className="pl-11 h-12 bg-white shadow-xs"
                    aria-label={t.common.searchPlaceholder}
                  />
                </div>
                <Button type="submit" size="lg" className="shrink-0">
                  {t.common.search}
                </Button>
              </form>

              {/* Primary CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/artisans">
                  <Button variant="navy" size="lg">
                    {t.home.heroCtaBrowse}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href="/heritage">
                  <Button variant="outline" size="lg">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    {t.home.heroCtaHeritage}
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" size="lg">
                    {t.home.heroCtaRegister}
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <BrandLogo
                variant="full"
                priority
                className="w-full max-w-[440px] bg-white p-4 sm:p-6 shadow-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Craft Categories */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
            {t.home.categoriesTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#546070]">
            {t.home.categoriesSubtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const IconComp = CATEGORY_ICONS[cat.icon] || Sparkles;
            const title =
              locale === "en"
                ? cat.nameEn
                : locale === "tcy" && cat.nameTcy
                ? cat.nameTcy
                : cat.nameKn;
            const desc = locale === "en" ? cat.descriptionEn : cat.descriptionKn;
            return (
              <Link
                key={cat.slug}
                href={`/artisans?category=${encodeURIComponent(cat.slug)}`}
                className="group"
              >
                <Card className="h-full transition-all group-hover:border-[#9e4f28]/50 group-hover:shadow-md">
                  <CardHeader className="flex flex-row items-start gap-3.5 pb-2">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f2ece1] text-[#9e4f28] group-hover:bg-[#9e4f28] group-hover:text-white transition-colors">
                      <IconComp className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-base sm:text-lg leading-snug">
                      {title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[#546070]">{desc}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Artisans */}
      <section className="border-y border-[#e2d8c8] bg-[#f2ece1]/45 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
                {t.home.featuredArtisansTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#546070]">
                {t.home.featuredArtisansSubtitle}
              </p>
            </div>
            <Link href="/artisans">
              <Button variant="outline">
                {t.home.heroCtaBrowse}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {artisans.map((artisan) => (
              <ArtisanCard key={artisan._id} artisan={artisan} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Digital Heritage */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
              {t.home.featuredHeritageTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#546070]">
              {t.home.featuredHeritageSubtitle}
            </p>
          </div>
          <Link href="/heritage">
            <Button variant="outline">
              {t.home.heroCtaHeritage}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {heritage.map((item) => {
            const title =
              locale !== "en" && item.titleKn ? item.titleKn : item.title;
            return (
              <Link key={item._id} href={`/heritage/${item._id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#9e4f28]">
                        {item.designCode}
                      </span>
                      <div className="flex gap-1.5">
                        <Badge variant="success">
                          <ShieldCheck className="h-3 w-3" />
                          {t.common.publicBadge}
                        </Badge>
                        {item.isSample && (
                          <Badge variant="accent">{t.common.sampleBadge}</Badge>
                        )}
                      </div>
                    </div>
                    <CardTitle className="mt-2 text-base sm:text-lg">
                      {title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-[#546070] line-clamp-3">
                      {item.description}
                    </p>
                    {item.approximateYear && (
                      <p className="text-xs font-medium text-[#1c2536]">
                        {item.approximateYear}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How KaushalaSetu Works */}
      <section className="border-t border-[#e2d8c8] bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
              {t.home.howItWorksTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#546070]">
              {t.home.howItWorksSubtitle}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: t.home.step1Title, desc: t.home.step1Desc },
              { title: t.home.step2Title, desc: t.home.step2Desc },
              { title: t.home.step3Title, desc: t.home.step3Desc },
              { title: t.home.step4Title, desc: t.home.step4Desc },
            ].map((step, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#e2d8c8] bg-[#faf7f2] p-5 space-y-2"
              >
                <h3 className="text-base font-bold text-[#9e4f28]">{step.title}</h3>
                <p className="text-sm text-[#546070] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Artisan Registration CTA Banner */}
          <div className="mt-10 rounded-2xl border border-[#9e4f28]/30 bg-[#1c2536] p-6 sm:p-8 text-white flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="text-xl sm:text-2xl font-bold">
                {t.home.artisanBannerTitle}
              </h3>
              <p className="text-sm sm:text-base text-white/80">
                {t.home.artisanBannerDesc}
              </p>
            </div>
            <Link href="/dashboard/artisan" className="shrink-0">
              <Button size="lg" className="bg-[#c58932] hover:bg-[#a97223] text-white">
                {t.home.artisanBannerCta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
