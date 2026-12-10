"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import type { ArtisanSummary } from "@/components/artisans/artisan-card";

const SERVICE_IMAGES = [
  "/journey/woodcraft/stage-02-drawing.jpg",
  "/journey/woodcraft/stage-02-frame.jpg",
  "/journey/woodcraft/stage-03.jpg",
  "/journey/woodcraft/stage-04.jpg",
  "/journey/woodcraft/stage-05.jpg",
];

function ServiceThumbnail({ index, title }: { index: number; title: string }) {
  return (
    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-sm border border-[#dcd4c4] bg-[#ece6da]">
      <Image
        src={SERVICE_IMAGES[index] || SERVICE_IMAGES[0]}
        alt={title}
        fill
        sizes="112px"
        className="object-cover"
      />
    </div>
  );
}

export function WoodcraftServices({
  carpentryArtisans,
}: {
  carpentryArtisans: ArtisanSummary[];
}) {
  const { t, locale } = useLanguage();
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  return (
    <section className="border-b border-[#dcd4c4] bg-[#fcfaf5] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#a65e45]">
            {t.woodServices.kicker}
          </p>
          <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1f211f]">
            {t.woodServices.title}
          </h2>
          <p className="text-sm sm:text-base text-[#77746d]">
            {t.woodServices.subtitle}
          </p>
        </div>

        <div className="divide-y divide-[#dcd4c4] border-y border-[#dcd4c4]">
          {t.woodServices.items.map((srv, idx) => {
            const isOpen = expandedSlug === srv.slug;
            return (
              <div key={srv.slug} className="py-6 space-y-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-4 max-w-3xl">
                    <ServiceThumbnail index={idx} title={srv.title} />
                    <div className="space-y-1">
                      <span className="font-mono text-xs text-[#a98445]">
                        0{idx + 1}
                      </span>
                      <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#1f211f]">
                        {srv.title}
                      </h3>
                      <p className="text-sm text-[#77746d]">{srv.summary}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setExpandedSlug(isOpen ? null : srv.slug)
                      }
                    >
                      {isOpen
                        ? t.woodServices.hideDetails
                        : t.woodServices.viewDetails}
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    <Link
                      href={`/enquiries/new?service=${encodeURIComponent(srv.title)}`}
                    >
                      <Button size="sm">
                        {t.woodServices.enquireNow}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>

                {isOpen && (
                  <div className="ml-0 md:ml-28 rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4 space-y-3">
                    <p className="text-sm text-[#1f211f] leading-relaxed">
                      {srv.details}
                    </p>
                    {carpentryArtisans.length > 0 && (
                      <div className="space-y-1.5 border-t border-[#dcd4c4] pt-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#77746d]">
                          {t.woodServices.availableArtisans}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {carpentryArtisans.map((art) => (
                            <Link
                              key={art._id}
                              href={`/artisans/${art._id}`}
                              className="inline-flex items-center gap-1.5 rounded-sm border border-[#dcd4c4] bg-[#fcfaf5] px-3 py-1 text-xs font-medium text-[#1f211f] hover:border-[#a65e45]"
                            >
                              <span>
                                {locale !== "en" && art.nameKn
                                  ? art.nameKn
                                  : art.name}
                              </span>
                              <span className="text-[#77746d]">
                                ({art.district})
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
