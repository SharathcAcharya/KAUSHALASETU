"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  Archive,
  Edit3,
  Send,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { formatDate } from "@/lib/utils";

interface HeritageDetail {
  _id: string;
  designCode: string;
  createdBy: string;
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
  adminFeedback?: string;
  auditTrail?: { action: string; actorRole: string; note?: string; at: string }[];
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

  // Edit mode state for owner/coordinator/admin
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editTitleKn, setEditTitleKn] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editMaterials, setEditMaterials] = useState("");
  const [editRedactionNotes, setEditRedactionNotes] = useState("");
  const [editPhotos, setEditPhotos] = useState<{ url: string; caption?: string }[]>([]);
  const [feedbackDraft, setFeedbackDraft] = useState("");

  const loadRecord = useCallback(async () => {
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
        const d: HeritageDetail = json.data.design;
        setDesign(d);
        setEditTitle(d.title || "");
        setEditTitleKn(d.titleKn || "");
        setEditDescription(d.description || "");
        setEditMaterials(d.materialsOrDetails || "");
        setEditRedactionNotes(d.redactionNotes || "");
        setEditPhotos(d.photos || []);
        setFeedbackDraft(d.adminFeedback || "");
      }
    } finally {
      setLoading(false);
    }
  }, [params.id, getIdToken, t.common.noResults]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadRecord();
    });
  }, [loadRecord]);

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
      setEditing(false);
      await loadRecord();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-[#77746d]">
        {t.common.loading}
      </div>
    );
  }

  if (error || !design) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <p className="text-[#77746d]">{error || t.common.noResults}</p>
        <Link href="/heritage">
          <Button variant="outline">{t.common.back}</Button>
        </Link>
      </div>
    );
  }

  const titleText =
    locale !== "en" && design.titleKn ? design.titleKn : design.title;

  const canManage = Boolean(
    appUser &&
      !design.isSample &&
      (appUser.role === "admin" ||
        appUser.role === "coordinator" ||
        design.createdBy === appUser.id)
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/heritage"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a65e45] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.common.back}
      </Link>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-[#a65e45]">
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
              {design.approvalStatus === "draft" && (
                <Badge variant="warning">{t.heritage.draftBadge}</Badge>
              )}
              {design.approvalStatus === "pending_review" && (
                <Badge variant="accent">{t.heritage.pendingReviewBadge}</Badge>
              )}
              {design.isSample && (
                <Badge variant="accent">{t.common.sampleBadge}</Badge>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <CardTitle className="font-editorial text-2xl">{titleText}</CardTitle>
            {canManage && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditing((v) => !v)}
              >
                <Edit3 className="h-4 w-4" />
                {editing ? t.common.cancel : t.heritage.editDesign}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {design.visibility === "private" && (
            <div className="rounded-lg border border-[#a98445]/45 bg-[#f2ead8] p-3 text-sm text-[#7a5d27]">
              {t.heritage.privateNotice}
            </div>
          )}

          {design.adminFeedback && (
            <div className="rounded-lg border border-[#a65e45]/40 bg-[#fbf1dc] p-3.5 text-sm text-[#7d4e10]">
              <p className="font-semibold">{t.heritage.adminFeedbackLabel}:</p>
              <p className="mt-1">{design.adminFeedback}</p>
            </div>
          )}

          {editing && canManage ? (
            <div className="space-y-4 rounded-xl border border-[#dcd4c4] bg-[#f5f1e8] p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ed-title" className="mb-1 block text-xs font-medium">
                    {t.heritage.designTitle} *
                  </label>
                  <Input
                    id="ed-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="ed-title-kn" className="mb-1 block text-xs font-medium">
                    {t.heritage.designTitle} (ಕನ್ನಡ)
                  </label>
                  <Input
                    id="ed-title-kn"
                    value={editTitleKn}
                    onChange={(e) => setEditTitleKn(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ed-desc" className="mb-1 block text-xs font-medium">
                  {t.heritage.description} *
                </label>
                <Textarea
                  id="ed-desc"
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ed-mat" className="mb-1 block text-xs font-medium">
                    {t.heritage.materialsDetails}
                  </label>
                  <Input
                    id="ed-mat"
                    value={editMaterials}
                    onChange={(e) => setEditMaterials(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="ed-redact" className="mb-1 block text-xs font-medium">
                    {t.heritage.redactionNotesLabel}
                  </label>
                  <Input
                    id="ed-redact"
                    value={editRedactionNotes}
                    onChange={(e) => setEditRedactionNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <span className="block text-xs font-medium">
                  {t.common.uploadImage} ({editPhotos.length}/12)
                </span>
                {editPhotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {editPhotos.map((p, idx) => (
                      <div key={idx} className="relative rounded-sm border border-[#dcd4c4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.url}
                          alt={`${editTitle} ${idx + 1}`}
                          className="h-20 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#a82c24] text-white cursor-pointer"
                          aria-label={t.common.removeImage}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {editPhotos.length < 12 && (
                  <CloudinaryImageUpload
                    folder="heritage"
                    multiple
                    onUploaded={(url) =>
                      setEditPhotos((prev) =>
                        prev.length < 12 ? [...prev, { url }] : prev
                      )
                    }
                  />
                )}
              </div>
              <Button
                type="button"
                onClick={() =>
                  handlePatch({
                    title: editTitle,
                    titleKn: editTitleKn || undefined,
                    description: editDescription,
                    materialsOrDetails: editMaterials || undefined,
                    redactionNotes: editRedactionNotes || undefined,
                    photos: editPhotos,
                  })
                }
              >
                {t.common.save}
              </Button>
            </div>
          ) : (
            <>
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

              <p className="text-base text-[#1f211f] leading-relaxed">
                {design.description}
              </p>

              <dl className="grid gap-4 rounded-xl border border-[#dcd4c4] bg-[#f5f1e8] p-4 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="font-semibold text-[#77746d]">
                    {t.heritage.attribution}
                  </dt>
                  <dd className="mt-0.5 text-[#1f211f]">{design.attribution}</dd>
                </div>
                {design.approximateYear && (
                  <div>
                    <dt className="font-semibold text-[#77746d]">
                      {t.heritage.approximateYear}
                    </dt>
                    <dd className="mt-0.5 text-[#1f211f]">
                      {design.approximateYear}
                    </dd>
                  </div>
                )}
                {design.notebookReference && (
                  <div>
                    <dt className="font-semibold text-[#77746d]">
                      {t.heritage.notebookRef}
                    </dt>
                    <dd className="mt-0.5 text-[#1f211f]">
                      {design.notebookReference}
                    </dd>
                  </div>
                )}
                {design.materialsOrDetails && (
                  <div>
                    <dt className="font-semibold text-[#77746d]">
                      {t.heritage.materialsDetails}
                    </dt>
                    <dd className="mt-0.5 text-[#1f211f]">
                      {design.materialsOrDetails}
                    </dd>
                  </div>
                )}
              </dl>

              {design.tags && design.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {design.tags.map((tag) => (
                    <Link key={tag} href={`/heritage?tag=${encodeURIComponent(tag)}`}>
                      <Badge variant="default">#{tag}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Owner / Coordinator Workflow Actions */}
          {canManage && (
            <div className="border-t border-[#dcd4c4] pt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {design.containsSensitiveInfo ? (
                  <Button
                    variant="outline"
                    onClick={() => handlePatch({ containsSensitiveInfo: false })}
                  >
                    {t.heritage.markRedactedSafe}
                  </Button>
                ) : (
                  <>
                    {design.approvalStatus === "draft" && (
                      <Button
                        variant="secondary"
                        onClick={() => handlePatch({ submitForReview: true })}
                      >
                        <Send className="h-4 w-4" />
                        {t.heritage.submitForReview}
                      </Button>
                    )}
                    {appUser?.role === "admin" &&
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
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => handlePatch({ isArchived: true })}
                >
                  <Archive className="h-4 w-4" />
                  {t.heritage.archiveRecord}
                </Button>
              </div>

              {appUser?.role === "admin" && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={feedbackDraft}
                    onChange={(e) => setFeedbackDraft(e.target.value)}
                    placeholder={t.heritage.feedbackPlaceholder}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      handlePatch({
                        adminFeedback: feedbackDraft,
                        approvalStatus: "draft",
                        visibility: "private",
                      })
                    }
                  >
                    {t.common.save}
                  </Button>
                </div>
              )}

              {design.auditTrail && design.auditTrail.length > 0 && (
                <div className="rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] p-3 space-y-1">
                  <p className="text-xs font-semibold text-[#77746d]">Audit Trail</p>
                  {design.auditTrail.map((entry, idx) => (
                    <p key={idx} className="text-xs text-[#1f211f]">
                      {formatDate(entry.at, locale)} · {entry.actorRole} · {entry.action}
                      {entry.note ? ` — ${entry.note}` : ""}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {actionMsg && (
            <p className="text-sm font-medium text-[#a65e45]">{actionMsg}</p>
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
