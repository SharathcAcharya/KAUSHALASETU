"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Lock, ShieldCheck, Archive } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageLightbox } from "@/components/ui/image-lightbox";

interface HeritageDetail {
  _id: string;
  designCode: string;
  title: string;
  titleKn?: string;
  craftCategory: string;
  description: string;
  photos: { url: string; caption?: string }[];
  attribution: string;
  approximateYear?: string;
  notebookReference?: string;
  materialsOrDetails?: string;
  tags: string[];
  visibility: "private" | "public";
  approvalStatus: "draft" | "pending_review" | "approved";
  containsSensitiveInfo: boolean;
  redactionNotes?: string;
  isSample?: boolean;
}

function HeritageDetailContent() {
  const params = useParams<{ id: string }>();
  const { t, locale } = useLanguage();
  const { appUser, getIdToken } = useAuth();
  const [design, setDesign] = useState<HeritageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadRecord = async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/heritage/${params.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || t.common.noResults);
      } else {
        setDesign(json.data.design);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getIdToken().then((token) =>
      fetch(`/api/heritage/${params.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((r) => r.json())
        .then((json) => {
          if (!active) return;
          if (!json.ok) {
            setError(json?.error?.message || t.common.noResults);
          } else {
            setDesign(json.data.design);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        })
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handlePatch = async (payload: Record<string, unknown>) => {
    setActionMsg("");
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/heritage/${params.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setActionMsg(json?.error?.message || t.common.errorGeneric);
    } else {
      setActionMsg(t.common.successSaved);
      loadRecord();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-[#546070]">
        {t.common.loading}
      </div>
    );
  }

  if (error || !design) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <p className="text-[#546070]">{error || t.common.noResults}</p>
        <Link href="/heritage">
          <Button variant="outline">{t.common.back}</Button>
        </Link>
      </div>
    );
  }

  const titleText =
    locale !== "en" && design.titleKn ? design.titleKn : design.title;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/heritage"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9e4f28] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.common.back}
      </Link>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-[#9e4f28]">
              {design.designCode}
            </span>
            <div className="flex flex-wrap gap-2">
              {design.visibility === "private" ? (
                <Badge variant="default">
                  <Lock className="h-3 w-3" />
                  {t.common.privateBadge}
                </Badge>
              ) : (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" />
                  {t.common.publicBadge}
                </Badge>
              )}
              {design.isSample && (
                <Badge variant="accent">{t.common.sampleBadge}</Badge>
              )}
            </div>
          </div>
          <CardTitle className="text-2xl">{titleText}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {design.visibility === "private" && (
            <div className="rounded-lg border border-[#b88428]/40 bg-[#f5ebd6] p-3 text-sm text-[#7a5410]">
              {t.heritage.privateNotice}
            </div>
          )}

          {design.photos && design.photos.length > 0 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {design.photos.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group overflow-hidden rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.url}
                      alt={p.caption || titleText}
                      className="w-full max-h-80 object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
              <ImageLightbox
                images={design.photos}
                initialIndex={lightboxIndex ?? 0}
                open={lightboxIndex !== null}
                onClose={() => setLightboxIndex(null)}
              />
            </>
          )}

          <p className="text-base text-[#1c2536] leading-relaxed">
            {design.description}
          </p>

          <dl className="grid gap-4 rounded-xl border border-[#e2d8c8] bg-[#faf7f2] p-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="font-semibold text-[#546070]">
                {t.heritage.attribution}
              </dt>
              <dd className="mt-0.5 text-[#1c2536]">{design.attribution}</dd>
            </div>
            {design.approximateYear && (
              <div>
                <dt className="font-semibold text-[#546070]">
                  {t.heritage.approximateYear}
                </dt>
                <dd className="mt-0.5 text-[#1c2536]">
                  {design.approximateYear}
                </dd>
              </div>
            )}
            {design.notebookReference && (
              <div>
                <dt className="font-semibold text-[#546070]">
                  {t.heritage.notebookRef}
                </dt>
                <dd className="mt-0.5 text-[#1c2536]">
                  {design.notebookReference}
                </dd>
              </div>
            )}
            {design.materialsOrDetails && (
              <div>
                <dt className="font-semibold text-[#546070]">
                  {t.heritage.materialsDetails}
                </dt>
                <dd className="mt-0.5 text-[#1c2536]">
                  {design.materialsOrDetails}
                </dd>
              </div>
            )}
          </dl>

          {design.tags && design.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {design.tags.map((tag) => (
                <Badge key={tag} variant="default">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}

          {appUser?.role === "admin" && !design.isSample && (
            <div className="border-t border-[#e2d8c8] pt-4 flex flex-wrap gap-2">
              {design.containsSensitiveInfo && (
                <Button
                  variant="outline"
                  onClick={() => handlePatch({ containsSensitiveInfo: false })}
                >
                  {t.heritage.markRedactedSafe}
                </Button>
              )}
              {!design.containsSensitiveInfo &&
                design.approvalStatus !== "approved" && (
                  <Button
                    onClick={() =>
                      handlePatch({
                        visibility: "public",
                        approvalStatus: "approved",
                      })
                    }
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {t.heritage.approveForPublic}
                  </Button>
                )}
              <Button
                variant="outline"
                onClick={() => handlePatch({ isArchived: true })}
              >
                <Archive className="h-4 w-4" />
                {t.heritage.archiveRecord}
              </Button>
            </div>
          )}

          {actionMsg && (
            <p className="text-sm font-medium text-[#9e4f28]">{actionMsg}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function HeritageDetailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <HeritageDetailContent />
    </Suspense>
  );
}
