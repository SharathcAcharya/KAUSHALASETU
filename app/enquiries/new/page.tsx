"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Info } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { KannadaVoiceInput } from "@/components/voice/kannada-voice-input";
import { CloudinaryImageUpload } from "@/components/upload/cloudinary-image-upload";

interface ArtisanOption {
  _id: string;
  name: string;
  nameKn?: string;
  location: string;
}

function NewEnquiryContent() {
  const { t, locale } = useLanguage();
  const { appUser, getIdToken } = useAuth();
  const searchParams = useSearchParams();

  const [artisans, setArtisans] = useState<ArtisanOption[]>([]);
  const requestedArtisanId = searchParams.get("artisanId") || "";
  const [artisanId, setArtisanId] = useState(requestedArtisanId);
  const [customerName, setCustomerName] = useState("");
  const [contactDetails, setContactDetails] = useState("");
  const [requiredService, setRequiredService] = useState(
    searchParams.get("service") || ""
  );
  const [description, setDescription] = useState("");
  const [referenceImageUrl, setReferenceImageUrl] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState(locale);
  const [location, setLocation] = useState("");
  const [expectedTimeline, setExpectedTimeline] = useState("");
  const [voiceTranscriptUsed, setVoiceTranscriptUsed] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  // Sync signed-in customer info into blank fields once AuthProvider resolves
  useEffect(() => {
    if (!appUser) return;
    queueMicrotask(() => {
      if (appUser.displayName && appUser.displayName !== "KaushalaSetu User") {
        setCustomerName((prev) => prev || appUser.displayName);
      }
      if (appUser.phone) {
        setContactDetails((prev) => prev || appUser.phone || "");
      }
      if (appUser.location) {
        setLocation((prev) => prev || appUser.location || "");
      }
    });
  }, [appUser]);

  useEffect(() => {
    let active = true;
    fetch("/api/artisans?limit=24")
      .then((r) => r.json())
      .then(async (json) => {
        if (!active) return;
        const list: ArtisanOption[] =
          json.ok && Array.isArray(json.data?.artisans) ? json.data.artisans : [];

        if (
          requestedArtisanId &&
          !list.some((a) => a._id === requestedArtisanId)
        ) {
          const singleRes = await fetch(`/api/artisans/${requestedArtisanId}`)
            .then((r) => r.json())
            .catch(() => null);
          if (active && singleRes?.ok && singleRes.data?.artisan) {
            list.unshift(singleRes.data.artisan);
          }
        }

        if (active) {
          setArtisans(list);
          if (!requestedArtisanId && list[0]?._id) {
            setArtisanId((prev) => prev || list[0]._id);
          }
        }
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      active = false;
    };
  }, [requestedArtisanId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const token = await getIdToken();
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          customerName,
          contactDetails,
          artisanId,
          requiredService,
          description,
          referenceImageUrl: referenceImageUrl || undefined,
          preferredLanguage,
          location,
          expectedTimeline: expectedTimeline || undefined,
          voiceTranscriptUsed,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 409 || json?.error?.code === "DUPLICATE_ENQUIRY") {
        setError(t.enquiries.duplicateError);
      } else if (!res.ok || !json?.ok) {
        setError(json?.error?.message || t.common.errorGeneric);
      } else {
        setSubmittedRef(json.data.enquiry.referenceCode);
      }
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Card className="border-[#246a46]/30">
          <CardContent className="p-8 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#246a46]" />
            <h1 className="text-2xl font-bold text-[#1c2536]">
              {t.enquiries.submittedSuccess}
            </h1>
            <p className="text-sm text-[#546070]">
              {t.enquiries.referenceNumber}:{" "}
              <span className="font-mono font-bold text-[#9e4f28]">
                {submittedRef}
              </span>
            </p>
            <p className="text-xs text-[#546070]">{t.enquiries.disclaimer}</p>
            <Button onClick={() => setSubmittedRef("")} variant="outline">
              {t.nav.newEnquiry}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{t.enquiries.title}</CardTitle>
          <CardDescription>{t.enquiries.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.customerName} *
                </label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.contactDetails} *
                </label>
                <Input
                  required
                  value={contactDetails}
                  onChange={(e) => setContactDetails(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.selectArtisan} *
                </label>
                <Select
                  required
                  value={artisanId}
                  onChange={(e) => setArtisanId(e.target.value)}
                >
                  {artisans.map((a) => (
                    <option key={a._id} value={a._id}>
                      {locale !== "en" && a.nameKn ? a.nameKn : a.name} ({a.location})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.requiredService} *
                </label>
                <Input
                  required
                  value={requiredService}
                  onChange={(e) => setRequiredService(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.location} *
                </label>
                <Input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t.enquiries.preferredLanguage}
                </label>
                <Select
                  value={preferredLanguage}
                  onChange={(e) =>
                    setPreferredLanguage(e.target.value as "kn" | "en" | "tcy")
                  }
                >
                  <option value="kn">{t.languages.kn}</option>
                  <option value="en">{t.languages.en}</option>
                  <option value="tcy">{t.languages.tcy}</option>
                </Select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t.enquiries.expectedTimeline}
              </label>
              <Input
                value={expectedTimeline}
                onChange={(e) => setExpectedTimeline(e.target.value)}
              />
            </div>

            <KannadaVoiceInput
              label={`${t.enquiries.description} *`}
              value={description}
              onChange={setDescription}
              onVoiceUsed={() => setVoiceTranscriptUsed(true)}
            />

            {appUser && (
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">
                  {t.enquiries.referenceImage}
                </label>
                <CloudinaryImageUpload
                  folder="enquiries"
                  currentUrl={referenceImageUrl}
                  onUploaded={setReferenceImageUrl}
                  onClear={() => setReferenceImageUrl("")}
                />
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-3 text-xs sm:text-sm text-[#546070]">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#9e4f28]" />
              <span>{t.enquiries.disclaimer}</span>
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-[#dcd4c4] bg-[#fcfaf5] p-3 text-xs sm:text-sm text-[#1f211f] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#a65e45]"
              />
              <span>{t.enquiries.consentLabel}</span>
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-[#fee4e2] p-3 text-sm font-medium text-[#911c13]">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={submitting || !consentAccepted}
              className="w-full sm:w-auto"
            >
              {submitting ? t.common.submitting : t.enquiries.submitEnquiry}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewEnquiryPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <NewEnquiryContent />
    </Suspense>
  );
}
