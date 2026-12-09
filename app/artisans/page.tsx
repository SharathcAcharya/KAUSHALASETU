"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Filter } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ArtisanCard, type ArtisanSummary } from "@/components/artisans/artisan-card";

function ArtisansDirectoryContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [district, setDistrict] = useState("");
  const [service, setService] = useState("");
  const [artisans, setArtisans] = useState<ArtisanSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadArtisans = async (params: {
    q: string;
    category: string;
    district: string;
    service: string;
  }) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (params.q.trim()) sp.set("q", params.q.trim());
      if (params.category) sp.set("category", params.category);
      if (params.district) sp.set("district", params.district);
      if (params.service) sp.set("service", params.service);
      const res = await fetch(`/api/artisans?${sp.toString()}`);
      const json = await res.json();
      if (json.ok && Array.isArray(json.data?.artisans)) {
        setArtisans(json.data.artisans);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (category) sp.set("category", category);
    if (district) sp.set("district", district);
    if (service) sp.set("service", service);
    fetch(`/api/artisans?${sp.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json.ok && Array.isArray(json.data?.artisans)) {
          setArtisans(json.data.artisans);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, district, service]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadArtisans({ q, category, district, service });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
          {t.artisans.title}
        </h1>
        <p className="text-sm sm:text-base text-[#546070]">
          {t.artisans.subtitle}
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-xl border border-[#e2d8c8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546070]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="pl-9"
          />
        </div>

        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t.artisans.filterCategory}
        >
          <option value="">
            {t.artisans.filterCategory}: {t.common.all}
          </option>
          <option value="goldsmith">{t.crafts.goldsmith}</option>
          <option value="carpentry">{t.crafts.carpentry}</option>
          <option value="blacksmith">{t.crafts.blacksmith}</option>
          <option value="stone-sculpture">{t.crafts.stoneSculpture}</option>
          <option value="other-traditional">{t.crafts.otherTraditional}</option>
        </Select>

        <Select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-label={t.artisans.filterDistrict}
        >
          <option value="">
            {t.artisans.filterDistrict}: {t.common.all}
          </option>
          <option value="Udupi">Udupi / ಉಡುಪಿ</option>
          <option value="Dakshina Kannada">Dakshina Kannada / ದಕ್ಷಿಣ ಕನ್ನಡ</option>
          <option value="Uttara Kannada">Uttara Kannada / ಉತ್ತರ ಕನ್ನಡ</option>
        </Select>

        <div className="flex gap-2">
          <Select
            value={service}
            onChange={(e) => setService(e.target.value)}
            aria-label={t.artisans.filterService}
          >
            <option value="">
              {t.artisans.filterService}: {t.common.all}
            </option>
            <option value="new_creation">{t.services.new_creation}</option>
            <option value="custom">{t.services.custom}</option>
            <option value="repair">{t.services.repair}</option>
            <option value="traditional">{t.services.traditional}</option>
            <option value="modern">{t.services.modern}</option>
            <option value="other">{t.services.other}</option>
          </Select>
          <Button type="submit" size="icon" aria-label={t.common.filter}>
            <Filter className="h-4 w-4" />
          </Button>
        </div>
      </form>

      {loading ? (
        <p className="py-12 text-center text-[#546070]">{t.common.loading}</p>
      ) : artisans.length === 0 ? (
        <div className="rounded-xl border border-[#e2d8c8] bg-white p-10 text-center text-[#546070]">
          {t.artisans.noArtisans}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {artisans.map((artisan) => (
            <ArtisanCard key={artisan._id} artisan={artisan} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ArtisansPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <ArtisansDirectoryContent />
    </Suspense>
  );
}
