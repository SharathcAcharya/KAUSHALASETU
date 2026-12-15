"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  MapPin,
  Award,
  Bookmark,
  ArrowLeft,
  MessageSquarePlus,
  BookOpen,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageLightbox } from "@/components/ui/image-lightbox";

interface ArtisanDetail {
  _id: string;
  name: string;
  nameKn?: string;
  profilePhoto?: string;
  location: string;
  district: string;
  state: string;
  yearsExperience: number;
  craftCategories: string[];
  skills: string[];
  servicesOffered: string[];
  bio: string;
  bioKn?: string;
  portfolioPhotos: { url: string; caption?: string }[];
  contactPreferences?: {
    phone?: string;
    whatsapp?: string;
    preferredMethod: "phone" | "whatsapp" | "platform";
  };
  availability: "available" | "busy" | "unavailable";
  isSample?: boolean;
}

interface PublicHeritageItem {
  _id: string;
  designCode: string;
  title: string;
  titleKn?: string;
}

interface ProductItem {
  _id: string;
  name: string;
  nameKn?: string;
  description: string;
  images: string[];
  materialDetails?: string;
  priceNote?: string;
}

function ArtisanProfileContent() {
  const params = useParams<{ id: string }>();
  const { t, locale } = useLanguage();
  const { appUser, getIdToken, refreshProfile } = useAuth();
  const [artisan, setArtisan] = useState<ArtisanDetail | null>(null);
  const [heritage, setHeritage] = useState<PublicHeritageItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/artisans/${params.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && json.data?.artisan) {
          setArtisan(json.data.artisan);
          setHeritage(json.data.heritage || []);
          setProducts(json.data.products || []);
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const isSaved = Boolean(
    appUser?.savedArtisanIds?.includes(params.id)
  );

  const handleToggleSave = async () => {
    const token = await getIdToken();
    if (!token) return;
    setSavingBookmark(true);
    try {
      await fetch(`/api/artisans/${params.id}/save`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      await refreshProfile();
    } finally {
      setSavingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-[#546070]">
        {t.common.loading}
      </div>
    );
  }

  if (!artisan) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center space-y-4">
        <p className="text-[#546070]">{t.common.noResults}</p>
        <Link href="/artisans">
          <Button variant="outline">{t.common.back}</Button>
        </Link>
      </div>
    );
  }

  const displayName =
    locale !== "en" && artisan.nameKn ? artisan.nameKn : artisan.name;
  const displayBio =
    locale !== "en" && artisan.bioKn ? artisan.bioKn : artisan.bio;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/artisans"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9e4f28] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.common.back}
      </Link>

      <Card>
        <CardHeader className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {artisan.profilePhoto ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={artisan.profilePhoto}
                alt={displayName}
                className="h-20 w-20 rounded-full border border-[#e2d8c8] object-cover shrink-0"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#f2ece1] border border-[#e2d8c8] text-2xl font-bold text-[#9e4f28]">
                {displayName.slice(0, 1)}
              </div>
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">{displayName}</CardTitle>
                {artisan.isSample && (
                  <Badge variant="accent">{t.common.sampleBadge}</Badge>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-sm text-[#546070]">
                <MapPin className="h-4 w-4 text-[#9e4f28]" />
                {artisan.location}, {artisan.district}, {artisan.state}
              </p>
              <p className="flex items-center gap-1.5 text-sm font-medium text-[#1c2536]">
                <Award className="h-4 w-4 text-[#b88428]" />
                {artisan.yearsExperience} {t.artisans.yearsExp}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {appUser && !artisan.isSample && (
              <Button
                variant="outline"
                onClick={handleToggleSave}
                disabled={savingBookmark}
              >
                <Bookmark
                  className={`h-4 w-4 ${isSaved ? "fill-[#9e4f28] text-[#9e4f28]" : ""}`}
                />
                {isSaved ? t.artisans.savedProfile : t.artisans.saveProfile}
              </Button>
            )}
            <Link href={`/enquiries/new?artisanId=${artisan._id}`}>
              <Button>
                <MessageSquarePlus className="h-4 w-4" />
                {t.artisans.sendEnquiry}
              </Button>
            </Link>
            {artisan.contactPreferences?.preferredMethod === "phone" &&
              artisan.contactPreferences.phone && (
                <a href={`tel:${artisan.contactPreferences.phone}`}>
                  <Button variant="outline">{artisan.contactPreferences.phone}</Button>
                </a>
              )}
            {artisan.contactPreferences?.preferredMethod === "whatsapp" &&
              artisan.contactPreferences.whatsapp && (
                <a
                  href={`https://wa.me/${artisan.contactPreferences.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline">WhatsApp</Button>
                </a>
              )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <p className="text-base text-[#1c2536] leading-relaxed">{displayBio}</p>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="text-base font-bold text-[#1c2536]">
                {t.artisans.skills}
              </h3>
              <div className="flex flex-wrap gap-2">
                {artisan.skills.map((skill, idx) => (
                  <Badge key={idx} variant="default" className="py-1 px-3">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-base font-bold text-[#1c2536]">
                {t.artisans.servicesOffered}
              </h3>
              <div className="flex flex-wrap gap-2">
                {artisan.servicesOffered.map((srv) => (
                  <Badge key={srv} variant="primary" className="py-1 px-3">
                    {t.services[srv as keyof typeof t.services] || srv}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {artisan.portfolioPhotos && artisan.portfolioPhotos.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#1c2536]">
                {t.artisans.portfolio}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {artisan.portfolioPhotos.map((photo, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightboxIndex(i)}
                    className="group overflow-hidden rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] text-left cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.caption || displayName}
                      className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {photo.caption && (
                      <p className="p-2.5 text-xs text-[#77746d]">{photo.caption}</p>
                    )}
                  </button>
                ))}
              </div>
              <ImageLightbox
                images={artisan.portfolioPhotos}
                initialIndex={lightboxIndex ?? 0}
                open={lightboxIndex !== null}
                onClose={() => setLightboxIndex(null)}
              />
            </div>
          )}

          {products.length > 0 && (
            <div className="space-y-3 border-t border-[#e2d8c8] pt-5">
              <h3 className="text-base font-bold text-[#1f211f]">
                {t.artisans.craftCatalogueTitle}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {products.map((prod) => {
                  const pName =
                    locale !== "en" && prod.nameKn ? prod.nameKn : prod.name;
                  return (
                    <div
                      key={prod._id}
                      className="flex flex-col justify-between rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-3.5 space-y-2.5"
                    >
                      <div className="space-y-2">
                        {prod.images[0] && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={prod.images[0]}
                            alt={pName}
                            className="h-40 w-full rounded-sm object-cover border border-[#dcd4c4]"
                          />
                        )}
                        <p className="font-semibold text-[#1f211f]">{pName}</p>
                        <p className="text-xs text-[#77746d]">{prod.description}</p>
                        {prod.materialDetails && (
                          <p className="text-xs text-[#1f211f]">
                            {prod.materialDetails}
                          </p>
                        )}
                      </div>
                      <Link
                        href={`/enquiries/new?artisanId=${artisan._id}&service=${encodeURIComponent(pName)}`}
                      >
                        <Button size="sm" variant="outline" className="w-full">
                          {t.artisans.sendEnquiry}
                        </Button>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {heritage.length > 0 && (
            <div className="space-y-3 border-t border-[#e2d8c8] pt-5">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#1c2536]">
                <BookOpen className="h-4 w-4 text-[#9e4f28]" />
                {t.heritage.title}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {heritage.map((h) => (
                  <Link
                    key={h._id}
                    href={`/heritage/${h._id}`}
                    className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-3 hover:border-[#9e4f28]"
                  >
                    <span className="font-mono text-xs text-[#9e4f28]">
                      {h.designCode}
                    </span>
                    <p className="font-semibold text-[#1c2536]">
                      {locale !== "en" && h.titleKn ? h.titleKn : h.title}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ArtisanProfilePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <ArtisanProfileContent />
    </Suspense>
  );
}
