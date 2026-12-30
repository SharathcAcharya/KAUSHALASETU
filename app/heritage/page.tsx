"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Lock,
  BookOpen,
  X,
  Clock,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { SmartVoiceAssistant } from "@/components/voice/smart-voice-assistant";

interface HeritageItem {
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
  tags: string[];
  visibility: "private" | "public";
  approvalStatus: "draft" | "pending_review" | "approved";
  containsSensitiveInfo: boolean;
  adminFeedback?: string;
  isSample?: boolean;
}

function HeritageVaultContent() {
  const { t, locale } = useLanguage();
  const { appUser, getIdToken } = useAuth();
  const searchParams = useSearchParams();

  const [scope, setScope] = useState<"public" | "manage">(
    searchParams.get("scope") === "manage" ? "manage" : "public"
  );
  const [designs, setDesigns] = useState<HeritageItem[]>([]);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [activeTag, setActiveTag] = useState(searchParams.get("tag") || "");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New heritage form state
  const [title, setTitle] = useState("");
  const [titleKn, setTitleKn] = useState("");
  const [craftCategory, setCraftCategory] = useState("goldsmith");
  const [description, setDescription] = useState("");
  const [attribution, setAttribution] = useState("");
  const [approximateYear, setApproximateYear] = useState("");
  const [notebookReference, setNotebookReference] = useState("");
  const [materialsOrDetails, setMaterialsOrDetails] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [photos, setPhotos] = useState<{ url: string; caption?: string }[]>([]);
  const [containsSensitiveInfo, setContainsSensitiveInfo] = useState(true);
  const [redactionNotes, setRedactionNotes] = useState("");
  const [submitForReview, setSubmitForReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState("");

  const canCreate = Boolean(
    appUser && ["artisan", "coordinator", "admin"].includes(appUser.role)
  );

  const loadDesigns = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (category) sp.set("category", category);
      if (activeTag) sp.set("tag", activeTag);

      let headers: Record<string, string> = {};
      if (scope === "manage" && canCreate) {
        sp.set("scope", "manage");
        const token = await getIdToken();
        if (token) headers = { Authorization: `Bearer ${token}` };
      }

      const res = await fetch(`/api/heritage?${sp.toString()}`, { headers });
      const json = await res.json();
      if (json.ok && Array.isArray(json.data?.designs)) {
        setDesigns(json.data.designs);
      }
    } finally {
      setLoading(false);
    }
  }, [q, category, activeTag, scope, canCreate, getIdToken]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadDesigns();
    });
  }, [loadDesigns]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg("");
    const token = await getIdToken();
    if (!token) {
      setFormMsg(t.common.authRequired);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/heritage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          titleKn: titleKn || undefined,
          craftCategory,
          description,
          attribution,
          approximateYear: approximateYear || undefined,
          notebookReference: notebookReference || undefined,
          materialsOrDetails: materialsOrDetails || undefined,
          tags: tagsInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          photos,
          visibility: "private",
          containsSensitiveInfo,
          redactionNotes: redactionNotes || undefined,
          submitForReview: !containsSensitiveInfo && submitForReview,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFormMsg(json?.error?.message || t.common.errorGeneric);
      } else {
        setFormMsg(t.common.successSaved);
        setTitle("");
        setTitleKn("");
        setDescription("");
        setApproximateYear("");
        setNotebookReference("");
        setMaterialsOrDetails("");
        setTagsInput("");
        setRedactionNotes("");
        setPhotos([]);
        setContainsSensitiveInfo(true);
        setSubmitForReview(false);
        setShowForm(false);
        setScope("manage");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1f211f]">
            {t.heritage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#77746d]">
            {t.heritage.subtitle}
          </p>
        </div>

        {canCreate && (
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            {t.heritage.addDesign}
          </Button>
        )}
      </div>

      {/* Vault Scope Tabs for Artisan / Coordinator / Admin */}
      {canCreate && (
        <div className="flex flex-wrap gap-2 border-b border-[#dcd4c4] pb-3">
          <Button
            type="button"
            size="sm"
            variant={scope === "public" ? "navy" : "outline"}
            onClick={() => setScope("public")}
          >
            <ShieldCheck className="h-4 w-4" />
            {t.heritage.publicVaultTab}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === "manage" ? "navy" : "outline"}
            onClick={() => setScope("manage")}
          >
            <Lock className="h-4 w-4" />
            {t.heritage.myRecordsTab}
          </Button>
        </div>
      )}

      {/* Privacy Notice Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-[#a98445]/45 bg-[#f2ead8]/70 p-4 text-sm text-[#7a5d27]">
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">{t.heritage.privacyWarningTitle}</p>
          <p className="mt-0.5">{t.heritage.privacyWarningBody}</p>
        </div>
      </div>

      {/* Add Heritage Form */}
      {showForm && canCreate && (
        <Card className="border-[#a65e45]/35">
          <CardHeader>
            <CardTitle>{t.heritage.addDesign}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <SmartVoiceAssistant
                onExtract={(extracted) => {
                  if (extracted.productName && !title) {
                    setTitle(extracted.productName);
                  }
                  if (extracted.craftCategory) {
                    setCraftCategory(extracted.craftCategory);
                  }
                  if (extracted.materials) {
                    setMaterialsOrDetails(extracted.materials);
                  }
                  if (extracted.skills.length > 0) {
                    setTagsInput(extracted.skills.join(", "));
                  }
                  if (extracted.description) {
                    setDescription(extracted.description);
                  }
                }}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="her-title" className="mb-1 block text-sm font-medium">
                    {t.heritage.designTitle} *
                  </label>
                  <Input
                    id="her-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="her-title-kn" className="mb-1 block text-sm font-medium">
                    {t.heritage.designTitle} (ಕನ್ನಡ)
                  </label>
                  <Input
                    id="her-title-kn"
                    value={titleKn}
                    onChange={(e) => setTitleKn(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="her-category" className="mb-1 block text-sm font-medium">
                    {t.heritage.craftCategory} *
                  </label>
                  <Select
                    id="her-category"
                    value={craftCategory}
                    onChange={(e) => setCraftCategory(e.target.value)}
                  >
                    <option value="goldsmith">{t.crafts.goldsmith}</option>
                    <option value="carpentry">{t.crafts.carpentry}</option>
                    <option value="blacksmith">{t.crafts.blacksmith}</option>
                    <option value="stone-sculpture">{t.crafts.stoneSculpture}</option>
                    <option value="other-traditional">{t.crafts.otherTraditional}</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="her-attr" className="mb-1 block text-sm font-medium">
                    {t.heritage.attribution} *
                  </label>
                  <Input
                    id="her-attr"
                    required
                    value={attribution}
                    onChange={(e) => setAttribution(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="her-year" className="mb-1 block text-sm font-medium">
                    {t.heritage.approximateYear}
                  </label>
                  <Input
                    id="her-year"
                    value={approximateYear}
                    onChange={(e) => setApproximateYear(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="her-ref" className="mb-1 block text-sm font-medium">
                    {t.heritage.notebookRef}
                  </label>
                  <Input
                    id="her-ref"
                    value={notebookReference}
                    onChange={(e) => setNotebookReference(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="her-desc" className="mb-1 block text-sm font-medium">
                  {t.heritage.description} *
                </label>
                <Textarea
                  id="her-desc"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="her-mat" className="mb-1 block text-sm font-medium">
                    {t.heritage.materialsDetails}
                  </label>
                  <Input
                    id="her-mat"
                    value={materialsOrDetails}
                    onChange={(e) => setMaterialsOrDetails(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-[#77746d]">
                    {t.heritage.materialsHelp}
                  </p>
                </div>
                <div>
                  <label htmlFor="her-tags" className="mb-1 block text-sm font-medium">
                    {t.heritage.tagsLabel}
                  </label>
                  <Input
                    id="her-tags"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="goldsmith, karavali, sketch"
                  />
                </div>
              </div>

              {/* Multi-Photo Upload */}
              <div className="space-y-2 rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] p-4">
                <span className="block text-sm font-medium">
                  {t.common.uploadImage} ({photos.length}/12)
                </span>
                <p className="text-xs text-[#77746d]">{t.heritage.photosLimitHelp}</p>
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {photos.map((p, idx) => (
                      <div
                        key={idx}
                        className="relative overflow-hidden rounded-sm border border-[#dcd4c4]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.url}
                          alt={`${title || "Heritage"} ${idx + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((_, i) => i !== idx))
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
                {photos.length < 12 && (
                  <CloudinaryImageUpload
                    folder="heritage"
                    multiple
                    onUploaded={(url) =>
                      setPhotos((prev) =>
                        prev.length < 12 ? [...prev, { url }] : prev
                      )
                    }
                  />
                )}
              </div>

              <div className="rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={containsSensitiveInfo}
                    onChange={(e) => {
                      setContainsSensitiveInfo(e.target.checked);
                      if (e.target.checked) setSubmitForReview(false);
                    }}
                    className="mt-1 h-4 w-4 accent-[#a65e45]"
                  />
                  <span>{t.heritage.containsSensitiveLabel}</span>
                </label>

                {!containsSensitiveInfo && (
                  <label className="flex items-start gap-2.5 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={submitForReview}
                      onChange={(e) => setSubmitForReview(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[#2c6848]"
                    />
                    <span>{t.heritage.submitForReview}</span>
                  </label>
                )}

                <Input
                  value={redactionNotes}
                  onChange={(e) => setRedactionNotes(e.target.value)}
                  placeholder={t.heritage.redactionNotesLabel}
                />

                <p className="text-xs text-[#77746d] leading-relaxed">
                  {t.heritage.consentGuide}
                </p>
              </div>

              {formMsg && (
                <p className="text-sm font-medium text-[#a65e45]">{formMsg}</p>
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? t.common.submitting : t.common.save}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  {t.common.cancel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Category Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadDesigns();
        }}
        className="flex flex-col sm:flex-row gap-3 rounded-xl border border-[#dcd4c4] bg-[#fcfaf5] p-4"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77746d]" />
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
          className="sm:w-64"
        >
          <option value="">
            {t.heritage.craftCategory}: {t.common.all}
          </option>
          <option value="goldsmith">{t.crafts.goldsmith}</option>
          <option value="carpentry">{t.crafts.carpentry}</option>
          <option value="blacksmith">{t.crafts.blacksmith}</option>
          <option value="stone-sculpture">{t.crafts.stoneSculpture}</option>
          <option value="other-traditional">{t.crafts.otherTraditional}</option>
        </Select>
        {activeTag && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveTag("")}
          >
            #{activeTag} <X className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button type="submit">{t.common.search}</Button>
      </form>

      {loading ? (
        <p className="py-12 text-center text-[#77746d]">{t.common.loading}</p>
      ) : designs.length === 0 ? (
        <div className="rounded-xl border border-[#dcd4c4] bg-[#fcfaf5] p-10 text-center text-[#77746d]">
          {t.heritage.noDesigns}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {designs.map((d) => {
            const titleText =
              locale !== "en" && d.titleKn ? d.titleKn : d.title;
            return (
              <Card key={d._id} className="h-full overflow-hidden flex flex-col justify-between">
                <Link href={`/heritage/${d._id}`} className="block group">
                  {d.photos?.[0]?.url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={d.photos[0].url}
                      alt={titleText}
                      className="h-44 w-full object-cover border-b border-[#dcd4c4]"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center bg-[#f2ead8] border-b border-[#dcd4c4] text-[#a65e45]/60">
                      <BookOpen className="h-10 w-10" />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#a65e45]">
                        {d.designCode}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {d.visibility === "private" ? (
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
                        {d.approvalStatus === "draft" && (
                          <Badge variant="warning">{t.heritage.draftBadge}</Badge>
                        )}
                        {d.approvalStatus === "pending_review" && (
                          <Badge variant="accent">
                            <Clock className="h-3 w-3" />
                            {t.heritage.pendingReviewBadge}
                          </Badge>
                        )}
                        {d.isSample && (
                          <Badge variant="accent">{t.common.sampleBadge}</Badge>
                        )}
                      </div>
                    </div>
                    <CardTitle className="mt-1.5 text-base sm:text-lg group-hover:text-[#a65e45]">
                      {titleText}
                    </CardTitle>
                  </CardHeader>
                </Link>
                <CardContent className="space-y-2">
                  <p className="text-sm text-[#77746d] line-clamp-3">
                    {d.description}
                  </p>
                  <p className="text-xs font-medium text-[#1f211f]">
                    {d.attribution}
                  </p>
                  {d.adminFeedback && (
                    <p className="rounded-sm bg-[#fbf1dc] px-2.5 py-1.5 text-xs text-[#7d4e10]">
                      {t.heritage.adminFeedbackLabel}: {d.adminFeedback}
                    </p>
                  )}
                  {d.tags && d.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {d.tags.slice(0, 4).map((tg) => (
                        <button
                          key={tg}
                          type="button"
                          onClick={() => setActiveTag(tg)}
                          className="rounded-sm border border-[#dcd4c4] bg-[#f5f1e8] px-2 py-0.5 text-[11px] text-[#77746d] hover:border-[#a65e45] cursor-pointer"
                        >
                          #{tg}
                        </button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function HeritageVaultPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <HeritageVaultContent />
    </Suspense>
  );
}
