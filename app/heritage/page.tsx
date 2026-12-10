"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Search,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Lock,
  BookOpen,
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
  isSample?: boolean;
}

export default function HeritageVaultPage() {
  const { t, locale } = useLanguage();
  const { appUser, getIdToken } = useAuth();
  const [designs, setDesigns] = useState<HeritageItem[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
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
  const [photoUrl, setPhotoUrl] = useState("");
  const [containsSensitiveInfo, setContainsSensitiveInfo] = useState(true);
  const [redactionNotes, setRedactionNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState("");

  const canCreate =
    appUser && ["artisan", "coordinator", "admin"].includes(appUser.role);

  const loadDesigns = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (category) sp.set("category", category);
      const res = await fetch(`/api/heritage?${sp.toString()}`);
      const json = await res.json();
      if (json.ok && Array.isArray(json.data?.designs)) {
        setDesigns(json.data.designs);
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
    fetch(`/api/heritage?${sp.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json.ok && Array.isArray(json.data?.designs)) {
          setDesigns(json.data.designs);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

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
          photos: photoUrl ? [{ url: photoUrl }] : [],
          visibility: "private",
          containsSensitiveInfo,
          redactionNotes: redactionNotes || undefined,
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
        setPhotoUrl("");
        setShowForm(false);
        loadDesigns();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
            {t.heritage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#546070]">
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

      {/* Privacy Notice Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-[#b88428]/40 bg-[#f5ebd6]/70 p-4 text-sm text-[#7a5410]">
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">{t.heritage.privacyWarningTitle}</p>
          <p className="mt-0.5">{t.heritage.privacyWarningBody}</p>
        </div>
      </div>

      {/* Add Heritage Form */}
      {showForm && canCreate && (
        <Card className="border-[#9e4f28]/30">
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
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.designTitle} *
                  </label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.designTitle} (ಕನ್ನಡ)
                  </label>
                  <Input
                    value={titleKn}
                    onChange={(e) => setTitleKn(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.craftCategory} *
                  </label>
                  <Select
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
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.attribution} *
                  </label>
                  <Input
                    required
                    value={attribution}
                    onChange={(e) => setAttribution(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.approximateYear}
                  </label>
                  <Input
                    value={approximateYear}
                    onChange={(e) => setApproximateYear(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.notebookRef}
                  </label>
                  <Input
                    value={notebookReference}
                    onChange={(e) => setNotebookReference(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.heritage.description} *
                </label>
                <Textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.materialsDetails}
                  </label>
                  <Input
                    value={materialsOrDetails}
                    onChange={(e) => setMaterialsOrDetails(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-[#546070]">
                    {t.heritage.materialsHelp}
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    {t.heritage.tagsLabel}
                  </label>
                  <Input
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="goldsmith, karavali, sketch"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  {t.common.uploadImage}
                </label>
                <CloudinaryImageUpload
                  folder="heritage"
                  currentUrl={photoUrl}
                  onUploaded={setPhotoUrl}
                  onClear={() => setPhotoUrl("")}
                />
              </div>

              <div className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-3.5 space-y-2">
                <label className="flex items-start gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={containsSensitiveInfo}
                    onChange={(e) => setContainsSensitiveInfo(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#9e4f28]"
                  />
                  <span>{t.heritage.containsSensitiveLabel}</span>
                </label>
                <Input
                  value={redactionNotes}
                  onChange={(e) => setRedactionNotes(e.target.value)}
                  placeholder={t.heritage.redactionNotesLabel}
                />
              </div>

              {formMsg && (
                <p className="text-sm font-medium text-[#9e4f28]">{formMsg}</p>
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
          loadDesigns();
        }}
        className="flex flex-col sm:flex-row gap-3 rounded-xl border border-[#e2d8c8] bg-white p-4"
      >
        <div className="relative flex-1">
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
        <Button type="submit">{t.common.search}</Button>
      </form>

      {loading ? (
        <p className="py-12 text-center text-[#546070]">{t.common.loading}</p>
      ) : designs.length === 0 ? (
        <div className="rounded-xl border border-[#e2d8c8] bg-white p-10 text-center text-[#546070]">
          {t.heritage.noDesigns}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {designs.map((d) => {
            const titleText =
              locale !== "en" && d.titleKn ? d.titleKn : d.title;
            return (
              <Link key={d._id} href={`/heritage/${d._id}`}>
                <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
                  {d.photos?.[0]?.url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={d.photos[0].url}
                      alt={titleText}
                      className="h-44 w-full object-cover border-b border-[#e2d8c8]"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center bg-[#f2ece1] border-b border-[#e2d8c8] text-[#9e4f28]/60">
                      <BookOpen className="h-10 w-10" />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#9e4f28]">
                        {d.designCode}
                      </span>
                      <div className="flex gap-1.5">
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
                        {d.isSample && (
                          <Badge variant="accent">{t.common.sampleBadge}</Badge>
                        )}
                      </div>
                    </div>
                    <CardTitle className="mt-1.5 text-base sm:text-lg">
                      {titleText}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-[#546070] line-clamp-3">
                      {d.description}
                    </p>
                    <p className="text-xs font-medium text-[#1c2536]">
                      {d.attribution}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
