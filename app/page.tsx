"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Search,
  ArrowRight,
  ShieldCheck,
  BookOpen,
  MapPin,
  Award,
  MessageSquarePlus,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand/brand-logo";
import { JewelleryJourney } from "@/components/home/jewellery-journey";
import { WoodcraftJourney } from "@/components/home/woodcraft-journey";
import { WoodcraftServices } from "@/components/home/woodcraft-services";
import { CraftDiscovery } from "@/components/home/craft-discovery";
import type { ArtisanSummary } from "@/components/artisans/artisan-card";

interface HeritageSummary {
  _id: string;
  designCode: string;
  title: string;
  titleKn?: string;
  craftCategory: string;
  description: string;
  attribution?: string;
  approximateYear?: string;
  isSample?: boolean;
}

export default function HomePage() {
  const hydrated = useHydrated();
  const { t, locale } = useLanguage();
  const { status, appUser } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [artisans, setArtisans] = useState<ArtisanSummary[]>([]);
  const [carpentryArtisans, setCarpentryArtisans] = useState<ArtisanSummary[]>([]);
  const [heritage, setHeritage] = useState<HeritageSummary[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/artisans?limit=4").then((r) => r.json()).catch(() => null),
      fetch("/api/artisans?category=carpentry&limit=4")
        .then((r) => r.json())
        .catch(() => null),
      fetch("/api/heritage?limit=3").then((r) => r.json()).catch(() => null),
    ]).then(([artRes, carpRes, herRes]) => {
      if (artRes?.ok && Array.isArray(artRes.data?.artisans)) {
        setArtisans(artRes.data.artisans);
      }
      if (carpRes?.ok && Array.isArray(carpRes.data?.artisans)) {
        setCarpentryArtisans(carpRes.data.artisans);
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

  const leadArtisan = artisans[0];
  const otherArtisans = artisans.slice(1, 4);

  const authenticatedDashboardHref =
    hydrated && status === "authenticated" && appUser
      ? appUser.role === "artisan" && !appUser.artisanOnboardingCompleted
        ? "/register/artisan"
        : `/dashboard/${appUser.role}`
      : null;

  const artisanCtaHref =
    hydrated &&
    status === "authenticated" &&
    appUser?.role === "artisan" &&
    appUser.artisanOnboardingCompleted
      ? "/dashboard/artisan"
      : "/register/artisan";

  return (
    <div className="flex flex-col">
      {/* 1. Cinematic Hero — fills complete first viewport below header */}
      <section className="min-h-[calc(100svh-var(--header-height))] flex items-center border-b border-[#dcd4c4] bg-[#f5f1e8]">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:py-8">
          <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 border-b border-[#a98445]/50 pb-1.5 text-xs sm:text-sm font-medium tracking-wide text-[#a65e45]">
                <span>{t.home.heroBadge}</span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-[3.15rem] font-semibold tracking-tight text-[#1f211f] leading-[1.16]">
                {t.home.heroTitle}
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-[#77746d] leading-relaxed">
                {t.home.heroSubtitle}
              </p>

              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2.5 pt-1 max-w-xl"
                role="search"
                aria-label={t.home.searchHeading}
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77746d]"
                    aria-hidden="true"
                  />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.common.searchPlaceholder}
                    className="pl-10 h-12 bg-[#fcfaf5] border-[#dcd4c4]"
                    aria-label={t.common.searchPlaceholder}
                  />
                </div>
                <Button type="submit" size="lg" variant="navy" className="shrink-0">
                  {t.common.search}
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/artisans">
                  <Button size="lg">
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
                <Link
                  href={authenticatedDashboardHref ?? "/register"}
                  className="px-2 py-2 text-sm font-semibold text-[#1f211f] underline decoration-[#a98445] underline-offset-4 hover:text-[#a65e45]"
                >
                  {authenticatedDashboardHref ? t.nav.dashboard : t.home.heroCtaRegister}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
              <div className="relative aspect-[4/3] w-full max-w-[440px] lg:max-w-[460px] xl:max-w-[520px] overflow-hidden rounded-md border border-[#dcd4c4] bg-[#1f211f] shadow-sm">
                <Image
                  src="/journey/hero-craft.jpg"
                  alt={t.meta.tagline}
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 520px"
                  className="object-cover"
                />
                <div className="absolute bottom-3 left-3 rounded-sm border border-[#dcd4c4]/40 bg-[#fcfaf5]/95 p-2 shadow-xs">
                  <BrandLogo variant="compact" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Goldsmith Jewellery Journey (3D PBR) */}
      <JewelleryJourney />

      {/* 3. Woodcraft Journey (3D Timber to Masterpiece) + Dedicated Woodcraft Services */}
      <WoodcraftJourney />
      <WoodcraftServices carpentryArtisans={carpentryArtisans} />

      {/* 4. Explore Traditional Crafts */}
      <CraftDiscovery />

      {/* 5. Featured Real Artisan Stories */}
      <section className="border-b border-[#dcd4c4] bg-[#fcfaf5] py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#dcd4c4] pb-5">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1f211f]">
                {t.home.craftedByHandsTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#77746d]">
                {t.home.craftedByHandsSubtitle}
              </p>
            </div>
            <Link
              href="/artisans"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#a65e45] hover:underline underline-offset-4"
            >
              {t.home.heroCtaBrowse}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {leadArtisan && (
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              <div className="lg:col-span-6 rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] p-6 sm:p-8 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {leadArtisan.profilePhoto ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={leadArtisan.profilePhoto}
                        alt={
                          locale !== "en" && leadArtisan.nameKn
                            ? leadArtisan.nameKn
                            : leadArtisan.name
                        }
                        className="h-18 w-18 rounded-md border border-[#dcd4c4] object-cover shrink-0"
                      />
                    ) : (
                      <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-md border border-[#a98445]/40 bg-[#fcfaf5] font-editorial text-2xl font-bold text-[#a65e45]">
                        {(locale !== "en" && leadArtisan.nameKn
                          ? leadArtisan.nameKn
                          : leadArtisan.name
                        ).slice(0, 1)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-editorial text-2xl font-semibold text-[#1f211f]">
                        {locale !== "en" && leadArtisan.nameKn
                          ? leadArtisan.nameKn
                          : leadArtisan.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#77746d]">
                        <MapPin className="h-3.5 w-3.5 text-[#a65e45]" />
                        {leadArtisan.location}, {leadArtisan.district}
                      </p>
                    </div>
                  </div>
                  {leadArtisan.isSample && (
                    <Badge variant="accent">{t.common.sampleBadge}</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm font-medium text-[#1f211f]">
                  <Award className="h-4 w-4 text-[#a98445]" />
                  <span>
                    {leadArtisan.yearsExperience} {t.artisans.yearsExp}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {leadArtisan.skills.map((sk, i) => (
                    <span
                      key={i}
                      className="rounded-sm border border-[#dcd4c4] bg-[#fcfaf5] px-2.5 py-1 text-xs text-[#1f211f]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="pt-2">
                  <Link href={`/artisans/${leadArtisan._id}`}>
                    <Button variant="navy">
                      {t.home.discoverProfile}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 divide-y divide-[#dcd4c4] border-y border-[#dcd4c4]">
                {otherArtisans.map((artisan) => {
                  const name =
                    locale !== "en" && artisan.nameKn
                      ? artisan.nameKn
                      : artisan.name;
                  return (
                    <div
                      key={artisan._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-editorial text-xl font-semibold text-[#1f211f]">
                            {name}
                          </h3>
                          {artisan.isSample && (
                            <Badge variant="accent">{t.common.sampleBadge}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-[#77746d]">
                          {artisan.location}, {artisan.district} ·{" "}
                          {artisan.yearsExperience} {t.artisans.yearsExp}
                        </p>
                        <p className="text-xs text-[#1f211f]/80">
                          {artisan.skills.slice(0, 2).join(" · ")}
                        </p>
                      </div>
                      <Link href={`/artisans/${artisan._id}`} className="shrink-0">
                        <Button variant="outline" size="sm">
                          {t.home.discoverProfile}
                        </Button>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. Digital Heritage Vault */}
      <section className="border-b border-[#dcd4c4] bg-[#f5f1e8] py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#dcd4c4] pb-5">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1f211f]">
                {t.home.featuredHeritageTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#77746d]">
                {t.home.featuredHeritageSubtitle}
              </p>
            </div>
            <Link href="/heritage">
              <Button variant="outline">
                {t.home.exploreVaultCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {heritage.map((item) => {
              const title =
                locale !== "en" && item.titleKn ? item.titleKn : item.title;
              return (
                <Link
                  key={item._id}
                  href={`/heritage/${item._id}`}
                  className="group flex flex-col justify-between rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-6 transition-colors hover:border-[#a98445]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#a65e45]">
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
                    <h3 className="font-editorial text-xl font-semibold text-[#1f211f] group-hover:text-[#a65e45]">
                      {title}
                    </h3>
                    <p className="text-sm text-[#77746d] line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[#dcd4c4] pt-3 text-xs text-[#77746d]">
                    {item.attribution || item.approximateYear}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Customer & Artisan Connection + Final CTA */}
      <section className="bg-[#1f211f] py-14 text-[#fcfaf5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#fcfaf5]">
              {t.home.artisanBannerTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#dcd4c4]">
              {t.home.artisanBannerDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/enquiries/new">
              <Button
                size="lg"
                variant="outline"
                className="border-[#dcd4c4]/40 bg-transparent text-[#fcfaf5] hover:bg-[#fcfaf5]/10"
              >
                <MessageSquarePlus className="h-4 w-4" />
                {t.nav.newEnquiry}
              </Button>
            </Link>
            <Link href={artisanCtaHref}>
              <Button
                size="lg"
                className="bg-[#a98445] hover:bg-[#bd9652] text-[#1f211f] font-semibold"
              >
                {artisanCtaHref === "/dashboard/artisan"
                  ? t.nav.dashboard
                  : t.home.artisanBannerCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
