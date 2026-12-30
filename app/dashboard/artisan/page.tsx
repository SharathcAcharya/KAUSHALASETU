"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";
import { KannadaVoiceInput } from "@/components/voice/kannada-voice-input";
import { SmartVoiceAssistant } from "@/components/voice/smart-voice-assistant";
import { LanguageSelector } from "@/components/layout/language-selector";
import { BrandLogo } from "@/components/brand/brand-logo";
import { X, Clock, AlertTriangle } from "lucide-react";
import { formatDate } from "@/lib/utils";

const CRAFT_SLUGS = [
  "goldsmith",
  "carpentry",
  "blacksmith",
  "stone-sculpture",
  "other-traditional",
] as const;

const SERVICE_TYPES = [
  "new_creation",
  "custom",
  "repair",
  "traditional",
  "modern",
  "other",
] as const;

interface EnquiryItem {
  _id: string;
  referenceCode: string;
  customerId?: string;
  customerName: string;
  contactDetails: string;
  requiredService: string;
  description: string;
  status: string;
  internalNotes?: { note: string; createdAt: string }[];
  createdAt: string;
}

interface OrderItem {
  _id: string;
  orderNumber: string;
  enquiryId?: string;
  customerId?: string;
  customerName: string;
  workDescription: string;
  agreedPrice?: string;
  makingCharges?: string;
  materialDetails?: string;
  deliveryNotes?: string;
  status: string;
  expectedCompletionDate?: string;
}

interface ProductItem {
  _id: string;
  name: string;
  nameKn?: string;
  craftCategory: string;
  description: string;
  images: string[];
  materialDetails?: string;
  priceNote?: string;
}

export default function ArtisanDashboardPage() {
  const { t, locale } = useLanguage();
  const { appUser, loading, getIdToken, refreshProfile } = useAuth();
  const router = useRouter();

  const [artisanId, setArtisanId] = useState<string>("");
  const [approvalStatus, setApprovalStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [name, setName] = useState("");
  const [nameKn, setNameKn] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [location, setLocation] = useState("");
  const [district, setDistrict] = useState("Udupi");
  const [stateName, setStateName] = useState("Karnataka");
  const [yearsExperience, setYearsExperience] = useState(5);
  const [craftCategories, setCraftCategories] = useState<string[]>(["goldsmith"]);
  const [servicesOffered, setServicesOffered] = useState<string[]>([
    "new_creation",
    "custom",
    "repair",
  ]);
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [availability, setAvailability] = useState<"available" | "busy" | "unavailable">("available");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [portfolioPhotos, setPortfolioPhotos] = useState<{ url: string; caption?: string }[]>([]);
  const [newPortfolioCaption, setNewPortfolioCaption] = useState("");

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [heritageRecords, setHeritageRecords] = useState<
    {
      _id: string;
      designCode: string;
      title: string;
      titleKn?: string;
      visibility: string;
      approvalStatus: string;
      containsSensitiveInfo: boolean;
      adminFeedback?: string;
    }[]
  >([]);
  const [notifications, setNotifications] = useState<
    {
      _id: string;
      titleKn: string;
      titleEn: string;
      messageKn: string;
      messageEn: string;
      isRead: boolean;
      createdAt: string;
    }[]
  >([]);
  const [dashError, setDashError] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [voiceNote, setVoiceNote] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // New / Edit Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodMsg, setProdMsg] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodNameKn, setProdNameKn] = useState("");
  const [prodCategory, setProdCategory] = useState("goldsmith");
  const [prodDesc, setProdDesc] = useState("");
  const [prodMaterial, setProdMaterial] = useState("");
  const [prodPriceNote, setProdPriceNote] = useState("");
  const [prodImages, setProdImages] = useState<string[]>([]);

  // New Order form state
  const [orderEnquiryId, setOrderEnquiryId] = useState("");
  const [orderCustomerId, setOrderCustomerId] = useState("");
  const [orderCustomerName, setOrderCustomerName] = useState("");
  const [orderWorkDesc, setOrderWorkDesc] = useState("");
  const [orderPrice, setOrderPrice] = useState("");
  const [orderMakingCharges, setOrderMakingCharges] = useState("");
  const [orderMaterialDetails, setOrderMaterialDetails] = useState("");
  const [orderDeliveryNotes, setOrderDeliveryNotes] = useState("");
  const [orderCompletion, setOrderCompletion] = useState("");
  const [orderMsg, setOrderMsg] = useState("");

  const loadData = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    setDashError("");

    try {
      const [aRes, eRes, oRes, pRes, hRes, nRes] = await Promise.all([
        fetch("/api/artisans?mine=true", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
        fetch("/api/enquiries", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
        fetch("/api/orders", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
        fetch("/api/products?mine=true", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
        fetch("/api/heritage?scope=manage", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
        fetch("/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json().catch(() => null)),
      ]);

      if (!aRes) {
        setDashError(t.common.errorGeneric);
        return;
      }

      if (aRes?.ok && aRes.data?.artisans?.[0]) {
        const a = aRes.data.artisans[0];
        setArtisanId(a._id);
        setApprovalStatus(a.approvalStatus || "pending");
        setName(a.name || "");
        setNameKn(a.nameKn || "");
        setProfilePhoto(a.profilePhoto || "");
        setLocation(a.location || "");
        setDistrict(a.district || "Udupi");
        setStateName(a.state || "Karnataka");
        setYearsExperience(a.yearsExperience ?? 0);
        setCraftCategories(a.craftCategories || ["goldsmith"]);
        setServicesOffered(a.servicesOffered || ["new_creation"]);
        setSkillsText((a.skills || []).join(", "));
        setBio(a.bio || "");
        setAvailability(a.availability || "available");
        setVisibility(a.visibility || "public");
        setPortfolioPhotos(a.portfolioPhotos || []);
      } else if (aRes?.ok && appUser?.role === "artisan") {
        // Incomplete artisan onboarding -> redirect to continue registration
        router.replace("/register/artisan");
        return;
      } else if (!aRes?.ok) {
        setDashError(aRes?.error?.message || t.common.errorGeneric);
      }

      if (eRes?.ok) setEnquiries(eRes.data.enquiries || []);
      if (oRes?.ok) setOrders(oRes.data.orders || []);
      if (pRes?.ok) setProducts(pRes.data.products || []);
      if (hRes?.ok) setHeritageRecords(hRes.data.designs || []);
      if (nRes?.ok) setNotifications(nRes.data.notifications || []);
    } catch {
      setDashError(t.common.errorGeneric);
    }
  }, [getIdToken, appUser, router, t.common.errorGeneric]);

  useEffect(() => {
    if (!appUser || !["artisan", "coordinator", "admin"].includes(appUser.role)) return;
    queueMicrotask(() => {
      void loadData();
    });
  }, [appUser, loadData]);

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) {
      if (list.length > 1) setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg("");
    const token = await getIdToken();
    if (!token) {
      setSaveMsg(t.common.authRequired);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/artisans", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          nameKn: nameKn || undefined,
          profilePhoto,
          location,
          district,
          state: stateName,
          preferredLanguage: locale,
          yearsExperience: Number(yearsExperience),
          craftCategories,
          servicesOffered,
          skills: skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          bio,
          portfolioPhotos,
          availability,
          visibility,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setSaveMsg(json?.error?.message || t.common.errorGeneric);
      } else {
        setSaveMsg(t.common.successSaved);
        setArtisanId(json.data.artisan._id);
        await refreshProfile();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEnquiryStatus = async (id: string, status: string) => {
    setDashError("");
    const token = await getIdToken();
    if (!token) {
      setDashError(t.common.authRequired);
      return;
    }
    const res = await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setDashError(json?.error?.message || t.common.errorGeneric);
      return;
    }
    loadData();
  };

  const handleAddEnquiryNote = async (id: string) => {
    const note = (noteDrafts[id] || "").trim();
    if (!note) return;
    setDashError("");
    const token = await getIdToken();
    if (!token) {
      setDashError(t.common.authRequired);
      return;
    }
    const res = await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ internalNote: note }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setDashError(json?.error?.message || t.common.errorGeneric);
      return;
    }
    setNoteDrafts((prev) => ({ ...prev, [id]: "" }));
    loadData();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artisanId) return;
    setOrderMsg("");
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        artisanId,
        enquiryId: orderEnquiryId || undefined,
        customerId: orderCustomerId || undefined,
        customerName: orderCustomerName,
        workDescription: orderWorkDesc,
        agreedPrice: orderPrice || undefined,
        makingCharges: orderMakingCharges || undefined,
        materialDetails: orderMaterialDetails || undefined,
        deliveryNotes: orderDeliveryNotes || undefined,
        expectedCompletionDate: orderCompletion || undefined,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      setOrderEnquiryId("");
      setOrderCustomerId("");
      setOrderCustomerName("");
      setOrderWorkDesc("");
      setOrderPrice("");
      setOrderMakingCharges("");
      setOrderMaterialDetails("");
      setOrderDeliveryNotes("");
      setOrderCompletion("");
      setOrderMsg(t.common.successSaved);
      loadData();
    } else {
      setOrderMsg(json?.error?.message || t.common.errorGeneric);
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName("");
    setProdNameKn("");
    setProdCategory("goldsmith");
    setProdDesc("");
    setProdMaterial("");
    setProdPriceNote("");
    setProdImages([]);
  };

  const handleStartEditProduct = (prod: ProductItem) => {
    setProdMsg("");
    setEditingProductId(prod._id);
    setProdName(prod.name);
    setProdNameKn(prod.nameKn || "");
    setProdCategory(prod.craftCategory || "goldsmith");
    setProdDesc(prod.description || "");
    setProdMaterial(prod.materialDetails || "");
    setProdPriceNote(prod.priceNote || "");
    setProdImages(Array.isArray(prod.images) ? prod.images : []);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdMsg("");
    const token = await getIdToken();
    if (!token) {
      setProdMsg(t.common.authRequired);
      return;
    }
    const endpoint = editingProductId
      ? `/api/products/${editingProductId}`
      : "/api/products";
    const method = editingProductId ? "PATCH" : "POST";
    const res = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: prodName,
        nameKn: prodNameKn || undefined,
        craftCategory: prodCategory,
        description: prodDesc,
        images: prodImages,
        materialDetails: prodMaterial || undefined,
        priceNote: prodPriceNote || undefined,
        isCustomisable: true,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      resetProductForm();
      setProdMsg(t.common.successSaved);
      loadData();
    } else if (res.status === 401) {
      setProdMsg(t.common.sessionExpired);
    } else if (res.status === 403) {
      setProdMsg(t.common.permissionDenied);
    } else {
      setProdMsg(json?.error?.message || t.common.errorGeneric);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setProdMsg("");
    const token = await getIdToken();
    if (!token) {
      setProdMsg(t.common.authRequired);
      return;
    }
    const res = await fetch(`/api/products/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setProdMsg(json?.error?.message || t.common.errorGeneric);
      return;
    }
    loadData();
  };

  if (loading) {
    return <div className="p-12 text-center">{t.common.loading}</div>;
  }

  if (!appUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p>{t.common.authRequired}</p>
        <Link href="/login">
          <Button>{t.nav.login}</Button>
        </Link>
      </div>
    );
  }

  if (!["artisan", "coordinator", "admin"].includes(appUser.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p className="text-base font-medium text-[#1f211f]">{t.common.unauthorized}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/register/artisan">
            <Button>{t.auth.registerArtisanCta}</Button>
          </Link>
          <Link href="/dashboard/customer">
            <Button variant="outline">{t.common.back}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo variant="emblem" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
              {t.dashboard.artisanTitle}
            </h1>
            <p className="text-sm text-[#546070]">{appUser.displayName}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelector compact />
          <Link href="/heritage">
            <Button variant="outline">{t.dashboard.myHeritage}</Button>
          </Link>
        </div>
      </div>

      {dashError && (
        <div
          role="alert"
          className="rounded-lg border border-[#b42318]/30 bg-[#fee4e2] p-3 text-sm font-medium text-[#911c13]"
        >
          {dashError}
        </div>
      )}

      {/* Application Approval Status Banner */}
      {artisanId && approvalStatus === "pending" && (
        <div className="flex items-start gap-3 rounded-lg border border-[#a98445]/50 bg-[#f2ead8] p-4 text-sm text-[#7a5d27]">
          <Clock className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">{t.auth.pendingApprovalTitle}</p>
            <p>{t.auth.pendingApprovalDesc}</p>
          </div>
        </div>
      )}
      {artisanId && approvalStatus === "rejected" && (
        <div className="flex items-start gap-3 rounded-lg border border-[#a82c24]/40 bg-[#fbeae9] p-4 text-sm text-[#8a231c]">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">{t.auth.rejectedApprovalTitle}</p>
            <p>{t.auth.rejectedApprovalDesc}</p>
          </div>
        </div>
      )}

      {/* Quick Section Navigation & Onboarding Guidance */}
      <div className="rounded-xl border border-[#dcd4c4] bg-[#fcfaf5] p-4 space-y-3">
        <div>
          <p className="text-sm font-bold text-[#1f211f]">
            {t.dashboard.artisanNextStepsTitle}
          </p>
          <p className="text-xs text-[#77746d]">
            {t.dashboard.artisanNextStepsDesc}
          </p>
        </div>
        <nav className="flex flex-wrap gap-2 text-xs font-medium" aria-label={t.dashboard.artisanTitle}>
          <a href="#artisan-profile" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.myProfile}</a>
          <a href="#artisan-skills" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.mySkills}</a>
          <a href="#artisan-services" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.myServices}</a>
          <a href="#artisan-photos" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.myPortfolio}</a>
          <a href="#artisan-enquiries" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.newEnquiries} ({enquiries.length})</a>
          <a href="#artisan-orders" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.orders.title} ({orders.length})</a>
          <a href="#artisan-heritage" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.myHeritage} ({heritageRecords.length})</a>
          <a href="#artisan-notifications" className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] px-3 py-1.5 hover:border-[#a65e45]">{t.dashboard.myNotifications} ({notifications.filter((n) => !n.isRead).length})</a>
        </nav>
      </div>

      {/* Kannada Voice Quick-Note */}
      <Card>
        <CardHeader>
          <CardTitle>{t.voice.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <KannadaVoiceInput
            value={voiceNote}
            onChange={setVoiceNote}
            placeholder={t.voice.manualFallbackHint}
          />
          {voiceNote.trim() && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOrderWorkDesc(voiceNote)}
            >
              {t.orders.createOrder} ←
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Profile Editor */}
      <Card id="artisan-profile">
        <CardHeader>
          <CardTitle>{t.artisans.registerTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.nameLabel} *
                </label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.nameLabel} (ಕನ್ನಡ)
                </label>
                <Input value={nameKn} onChange={(e) => setNameKn(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.locationLabel} *
                </label>
                <Input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.districtLabel} *
                </label>
                <Input
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.experienceLabel} *
                </label>
                <Input
                  type="number"
                  min={0}
                  max={90}
                  required
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.availability}
                </label>
                <Select
                  value={availability}
                  onChange={(e) =>
                    setAvailability(
                      e.target.value as "available" | "busy" | "unavailable"
                    )
                  }
                >
                  <option value="available">{t.artisans.available}</option>
                  <option value="busy">{t.artisans.busy}</option>
                  <option value="unavailable">{t.artisans.unavailable}</option>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                {t.artisans.filterCategory}
              </label>
              <div className="flex flex-wrap gap-2">
                {CRAFT_SLUGS.map((slug) => {
                  const active = craftCategories.includes(slug);
                  const labelMap: Record<string, string> = {
                    goldsmith: t.crafts.goldsmith,
                    carpentry: t.crafts.carpentry,
                    blacksmith: t.crafts.blacksmith,
                    "stone-sculpture": t.crafts.stoneSculpture,
                    "other-traditional": t.crafts.otherTraditional,
                  };
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() =>
                        toggleItem(craftCategories, slug, setCraftCategories)
                      }
                      className={`min-h-10 rounded-lg border px-3 py-1.5 text-sm font-medium cursor-pointer ${
                        active
                          ? "border-[#9e4f28] bg-[#9e4f28] text-white"
                          : "border-[#e2d8c8] bg-[#faf7f2] text-[#1c2536]"
                      }`}
                    >
                      {labelMap[slug]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div id="artisan-services" className="space-y-2">
              <label className="block text-sm font-medium">
                {t.artisans.servicesOffered}
              </label>
              <div className="flex flex-wrap gap-2">
                {SERVICE_TYPES.map((srv) => {
                  const active = servicesOffered.includes(srv);
                  return (
                    <button
                      key={srv}
                      type="button"
                      onClick={() =>
                        toggleItem(servicesOffered, srv, setServicesOffered)
                      }
                      className={`min-h-10 rounded-lg border px-3 py-1.5 text-sm font-medium cursor-pointer ${
                        active
                          ? "border-[#1c2536] bg-[#1c2536] text-white"
                          : "border-[#e2d8c8] bg-[#faf7f2] text-[#1c2536]"
                      }`}
                    >
                      {t.services[srv]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div id="artisan-skills">
              <label htmlFor="dash-skills" className="mb-1 block text-sm font-medium">
                {t.artisans.skillsLabel} *
              </label>
              <Input
                id="dash-skills"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
              <p className="mt-1 text-xs text-[#77746d]">{t.artisans.skillsHelp}</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t.artisans.bioLabel} *
              </label>
              <Textarea
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.artisans.visibilityLabel}
                </label>
                <Select
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as "public" | "private")
                  }
                >
                  <option value="public">{t.artisans.publicVisibility}</option>
                  <option value="private">{t.artisans.privateVisibility}</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.common.uploadImage}
                </label>
                <CloudinaryImageUpload
                  folder="profiles"
                  currentUrl={profilePhoto}
                  onUploaded={setProfilePhoto}
                  onClear={() => setProfilePhoto("")}
                />
              </div>
            </div>

            {/* Portfolio Photos */}
            <div id="artisan-photos" className="space-y-3 rounded-xl border border-[#dcd4c4] bg-[#f5f1e8] p-4">
              <label className="block text-sm font-semibold text-[#1c2536]">
                {t.artisans.portfolio} ({portfolioPhotos.length}/20)
              </label>
              {portfolioPhotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {portfolioPhotos.map((p, idx) => (
                    <div
                      key={idx}
                      className="relative overflow-hidden rounded-lg border border-[#e2d8c8] bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt={p.caption || t.artisans.portfolio}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPortfolioPhotos((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#b42318] text-white cursor-pointer"
                        aria-label={t.common.removeImage}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      {p.caption && (
                        <p className="truncate px-2 py-1 text-xs text-[#546070]">
                          {p.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <Input
                  value={newPortfolioCaption}
                  onChange={(e) => setNewPortfolioCaption(e.target.value)}
                  placeholder={t.artisans.photoCaptionPlaceholder}
                  className="sm:max-w-xs"
                />
                <CloudinaryImageUpload
                  folder="portfolios"
                  multiple
                  onUploaded={(url) => {
                    setPortfolioPhotos((prev) => [
                      ...prev,
                      { url, caption: newPortfolioCaption.trim() || undefined },
                    ]);
                    setNewPortfolioCaption("");
                  }}
                />
              </div>
            </div>

            {saveMsg && (
              <p className="text-sm font-medium text-[#9e4f28]">{saveMsg}</p>
            )}

            <Button type="submit" size="lg" disabled={saving}>
              {saving ? t.common.saving : t.common.save}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Product Catalogue Management */}
      {artisanId && (
        <Card>
          <CardHeader>
            <CardTitle>{t.products.catalogueTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              onSubmit={handleCreateProduct}
              className="space-y-3 rounded-lg border border-[#dcd4c4] bg-[#f5f1e8] p-4"
            >
              <p className="text-sm font-bold">{t.products.smartCreateTitle}</p>
              <SmartVoiceAssistant
                title={t.products.speakAboutProduct}
                onExtract={(extracted) => {
                  if (extracted.productName && !prodName) {
                    setProdName(extracted.productName);
                  }
                  if (extracted.craftCategory) {
                    setProdCategory(extracted.craftCategory);
                  }
                  if (extracted.materials) {
                    setProdMaterial(extracted.materials);
                  }
                  if (extracted.description) {
                    setProdDesc(extracted.description);
                  }
                }}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  placeholder={t.products.namePlaceholder}
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                />
                <Input
                  placeholder={t.products.nameKnPlaceholder}
                  value={prodNameKn}
                  onChange={(e) => setProdNameKn(e.target.value)}
                />
                <Select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                >
                  <option value="goldsmith">{t.crafts.goldsmith}</option>
                  <option value="carpentry">{t.crafts.carpentry}</option>
                  <option value="blacksmith">{t.crafts.blacksmith}</option>
                  <option value="stone-sculpture">{t.crafts.stoneSculpture}</option>
                  <option value="other-traditional">{t.crafts.otherTraditional}</option>
                </Select>
                <Input
                  placeholder={t.products.materialPlaceholder}
                  value={prodMaterial}
                  onChange={(e) => setProdMaterial(e.target.value)}
                />
              </div>
              <Textarea
                required
                rows={2}
                placeholder={t.products.descPlaceholder}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
              />
              <Input
                placeholder={t.products.priceNotePlaceholder}
                value={prodPriceNote}
                onChange={(e) => setProdPriceNote(e.target.value)}
              />
              <div className="space-y-2">
                {prodImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {prodImages.map((u, idx) => (
                      <div key={idx} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="" className="h-16 w-16 rounded-sm object-cover border border-[#dcd4c4]" />
                        <button
                          type="button"
                          onClick={() =>
                            setProdImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={t.common.removeImage}
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#b42318] text-white cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <CloudinaryImageUpload
                  folder="products"
                  multiple
                  onUploaded={(url) => setProdImages((prev) => [...prev, url])}
                />
              </div>
              {prodMsg && (
                <p className="text-xs font-medium text-[#9e4f28]">{prodMsg}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm">
                  {t.common.save}
                </Button>
                {editingProductId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      resetProductForm();
                      setProdMsg("");
                    }}
                  >
                    {t.common.cancel}
                  </Button>
                )}
              </div>
            </form>

            {products.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((prod) => (
                  <div
                    key={prod._id}
                    className="rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-3.5 space-y-2"
                  >
                    {prod.images[0] && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={prod.images[0]}
                        alt={prod.name}
                        className="h-36 w-full rounded-sm object-cover border border-[#dcd4c4]"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm">
                        {locale !== "en" && prod.nameKn ? prod.nameKn : prod.name}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditProduct(prod)}
                          className="text-xs text-[#1f211f] hover:underline cursor-pointer"
                        >
                          {t.common.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod._id)}
                          className="text-xs text-[#a82c24] hover:underline cursor-pointer"
                        >
                          {t.common.delete}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#77746d]">{prod.description}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Enquiries & Orders */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="artisan-enquiries">
          <CardHeader>
            <CardTitle>{t.dashboard.newEnquiries}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {enquiries.length === 0 ? (
              <p className="text-sm text-[#546070]">{t.enquiries.noEnquiries}</p>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq._id}
                  className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#9e4f28]">
                      {enq.referenceCode}
                    </span>
                    <span className="text-xs text-[#546070]">
                      {formatDate(enq.createdAt, locale)}
                    </span>
                  </div>
                  <p className="font-semibold">
                    {enq.customerName} — {enq.requiredService}
                  </p>
                  <p className="text-sm text-[#546070]">{enq.description}</p>
                  <p className="text-xs font-medium text-[#1c2536]">
                    {enq.contactDetails}
                  </p>
                  <Select
                    value={enq.status}
                    onChange={(e) =>
                      handleUpdateEnquiryStatus(enq._id, e.target.value)
                    }
                  >
                    {Object.keys(t.enquiries.statuses).map((st) => (
                      <option key={st} value={st}>
                        {
                          t.enquiries.statuses[
                            st as keyof typeof t.enquiries.statuses
                          ]
                        }
                      </option>
                    ))}
                  </Select>

                  {/* Internal Notes */}
                  {enq.internalNotes && enq.internalNotes.length > 0 && (
                    <div className="space-y-1 border-t border-[#e2d8c8] pt-2">
                      <p className="text-xs font-semibold text-[#546070]">
                        {t.enquiries.internalNotes}
                      </p>
                      {enq.internalNotes.map((n, i) => (
                        <p key={i} className="text-xs text-[#1c2536] bg-white rounded px-2 py-1 border border-[#e2d8c8]">
                          {n.note}
                        </p>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={noteDrafts[enq._id] || ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [enq._id]: e.target.value,
                        }))
                      }
                      placeholder={t.enquiries.addNote}
                      className="min-h-9 text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddEnquiryNote(enq._id)}
                    >
                      {t.enquiries.addNote}
                    </Button>
                  </div>
                  {artisanId &&
                    approvalStatus === "approved" &&
                    enq.status !== "cancelled" &&
                    !orders.some(
                      (o) => o.enquiryId === enq._id && o.status !== "cancelled"
                    ) && (
                      <div className="pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setOrderEnquiryId(enq._id);
                            setOrderCustomerId(enq.customerId || "");
                            setOrderCustomerName(enq.customerName);
                            setOrderWorkDesc(
                              `${enq.requiredService}: ${enq.description}`.slice(0, 1800)
                            );
                            setOrderMsg("");
                          }}
                        >
                          {t.orders.createOrder} ({enq.referenceCode})
                        </Button>
                      </div>
                    )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card id="artisan-orders">
          <CardHeader>
            <CardTitle>{t.orders.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-[#546070]">{t.orders.noPaymentNotice}</p>

            {artisanId && approvalStatus === "approved" ? (
              <form
                onSubmit={handleCreateOrder}
                className="space-y-2.5 rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{t.orders.createOrder}</p>
                  {orderEnquiryId && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrderEnquiryId("");
                        setOrderCustomerId("");
                      }}
                      className="text-xs text-[#a65e45] underline cursor-pointer"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                </div>
                {orderMsg && (
                  <p className="text-xs font-medium text-[#a65e45]">{orderMsg}</p>
                )}
                <Input
                  required
                  placeholder={t.enquiries.customerName}
                  value={orderCustomerName}
                  onChange={(e) => setOrderCustomerName(e.target.value)}
                />
                <Textarea
                  required
                  placeholder={t.orders.workDescription}
                  value={orderWorkDesc}
                  onChange={(e) => setOrderWorkDesc(e.target.value)}
                  rows={2}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder={t.orders.agreedPrice}
                    value={orderPrice}
                    onChange={(e) => setOrderPrice(e.target.value)}
                  />
                  <Input
                    placeholder={t.orders.makingCharges}
                    value={orderMakingCharges}
                    onChange={(e) => setOrderMakingCharges(e.target.value)}
                  />
                  <Input
                    placeholder={t.orders.materialDetails}
                    value={orderMaterialDetails}
                    onChange={(e) => setOrderMaterialDetails(e.target.value)}
                  />
                  <Input
                    placeholder={t.orders.expectedCompletion}
                    value={orderCompletion}
                    onChange={(e) => setOrderCompletion(e.target.value)}
                  />
                </div>
                <Input
                  placeholder={t.orders.deliveryNotes}
                  value={orderDeliveryNotes}
                  onChange={(e) => setOrderDeliveryNotes(e.target.value)}
                />
                <Button type="submit" size="sm">
                  {t.orders.createOrder}
                </Button>
              </form>
            ) : artisanId ? (
              <p className="rounded-md border border-[#a98445]/40 bg-[#f2ead8] p-3 text-xs text-[#7a5d27]">
                {t.auth.pendingApprovalDesc}
              </p>
            ) : null}

            {orders.length === 0 ? (
              <p className="text-sm text-[#546070]">{t.orders.noOrders}</p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="rounded-lg border border-[#e2d8c8] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#9e4f28]">
                        {ord.orderNumber}
                      </span>
                      <Badge variant="default">
                        {t.orders.statuses[
                          ord.status as keyof typeof t.orders.statuses
                        ] || ord.status}
                      </Badge>
                    </div>
                    <p className="font-semibold text-sm">{ord.customerName}</p>
                    <p className="text-sm text-[#546070]">{ord.workDescription}</p>
                    <Select
                      value={ord.status}
                      onChange={(e) =>
                        handleUpdateOrderStatus(ord._id, e.target.value)
                      }
                    >
                      {Object.keys(t.orders.statuses).map((st) => (
                        <option key={st} value={st}>
                          {
                            t.orders.statuses[
                              st as keyof typeof t.orders.statuses
                            ]
                          }
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Private & Draft Heritage Records + Notifications & Account Settings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="artisan-heritage">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t.dashboard.myHeritage}</CardTitle>
            <Link href="/heritage?scope=manage">
              <Button size="sm" variant="outline">{t.heritage.addDesign}</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {heritageRecords.length === 0 ? (
              <p className="text-sm text-[#77746d]">{t.heritage.noDesigns}</p>
            ) : (
              heritageRecords.map((h) => (
                <Link
                  key={h._id}
                  href={`/heritage/${h._id}`}
                  className="block rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-3 hover:border-[#a65e45]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#a65e45]">{h.designCode}</span>
                    <div className="flex gap-1.5">
                      <Badge variant="default">
                        {h.visibility === "private" ? t.common.privateBadge : t.common.publicBadge}
                      </Badge>
                      <Badge variant={h.approvalStatus === "approved" ? "success" : "warning"}>
                        {h.approvalStatus === "approved"
                          ? t.common.approvedBadge
                          : h.approvalStatus === "pending_review"
                          ? t.heritage.pendingReviewBadge
                          : t.heritage.draftBadge}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#1f211f]">
                    {locale !== "en" && h.titleKn ? h.titleKn : h.title}
                  </p>
                  {h.adminFeedback && (
                    <p className="mt-1 text-xs text-[#7d4e10]">{h.adminFeedback}</p>
                  )}
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card id="artisan-notifications">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t.dashboard.myNotifications}</CardTitle>
            {notifications.some((n) => !n.isRead) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  const token = await getIdToken();
                  if (!token) return;
                  await fetch("/api/notifications", {
                    method: "PATCH",
                    headers: { Authorization: `Bearer ${token}` },
                  });
                  loadData();
                }}
              >
                {t.notifications.markAllRead}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2.5">
            {notifications.length === 0 ? (
              <p className="text-sm text-[#77746d]">{t.notifications.empty}</p>
            ) : (
              notifications.slice(0, 10).map((n) => (
                <div
                  key={n._id}
                  className={`rounded-md border border-[#dcd4c4] p-3 text-xs space-y-1 ${
                    n.isRead ? "bg-[#fcfaf5]" : "bg-[#f2ead8]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1f211f]">
                      {locale === "en" ? n.titleEn : n.titleKn}
                    </span>
                    <span className="text-[#77746d]">{formatDate(n.createdAt, locale)}</span>
                  </div>
                  <p className="text-[#77746d]">
                    {locale === "en" ? n.messageEn : n.messageKn}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card id="artisan-settings">
        <CardHeader>
          <CardTitle>{t.dashboard.accountSettings}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#77746d]">
          <span>{appUser.email}</span>
          <LanguageSelector />
        </CardContent>
      </Card>
    </div>
  );
}
