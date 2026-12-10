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
  const [artisanId, setArtisanId] = useState(searchParams.get("artisanId") || "");
  const [customerName, setCustomerName] = useState(appUser?.displayName || "");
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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  useEffect(() => {
    fetch("/api/artisans?limit=24")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && Array.isArray(json.data?.artisans)) {
          setArtisans(json.data.artisans);
          if (!artisanId && json.data.artisans[0]?._id) {
            setArtisanId(json.data.artisans[0]._id);
          }
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const json = await res.json();
      if (!res.ok || !json.ok) {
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

            {error && (
              <p className="rounded-lg bg-[#fee4e2] p-3 text-sm font-medium text-[#911c13]">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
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
