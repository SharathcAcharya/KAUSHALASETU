"use client";

import Link from "next/link";
import { MapPin, Award, ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface ArtisanSummary {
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
  availability: "available" | "busy" | "unavailable";
  isSample?: boolean;
}

export function ArtisanCard({ artisan }: { artisan: ArtisanSummary }) {
  const { t, locale } = useLanguage();
  const displayName =
    locale !== "en" && artisan.nameKn ? artisan.nameKn : artisan.name;

  const availabilityBadge =
    artisan.availability === "available" ? (
      <Badge variant="success">{t.artisans.available}</Badge>
    ) : artisan.availability === "busy" ? (
      <Badge variant="warning">{t.artisans.busy}</Badge>
    ) : (
      <Badge variant="default">{t.artisans.unavailable}</Badge>
    );

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              {artisan.profilePhoto ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={artisan.profilePhoto}
                  alt={displayName}
                  className="h-14 w-14 rounded-full border border-[#e2d8c8] object-cover shrink-0"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f2ece1] border border-[#e2d8c8] text-lg font-bold text-[#9e4f28]">
                  {displayName.slice(0, 1)}
                </div>
              )}
              <div>
                <CardTitle className="text-base sm:text-lg">{displayName}</CardTitle>
                <p className="mt-0.5 flex items-center gap-1 text-xs sm:text-sm text-[#546070]">
                  <MapPin className="h-3.5 w-3.5 text-[#9e4f28] shrink-0" />
                  <span>
                    {artisan.location}, {artisan.district}
                  </span>
                </p>
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {availabilityBadge}
            {artisan.isSample && (
              <Badge variant="accent">{t.common.sampleBadge}</Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="flex items-center gap-1.5 text-sm font-medium text-[#1c2536]">
            <Award className="h-4 w-4 text-[#b88428]" />
            <span>
              {artisan.yearsExperience} {t.artisans.yearsExp}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {artisan.skills.slice(0, 3).map((skill, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#faf7f2] border border-[#e2d8c8] px-2 py-0.5 text-xs text-[#1c2536]"
              >
                {skill}
              </span>
            ))}
          </div>
        </CardContent>
      </div>

      <CardFooter className="gap-2 pt-2">
        <Link href={`/artisans/${artisan._id}`} className="w-full">
          <Button variant="outline" className="w-full justify-between">
            <span>{t.common.viewDetails}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
