"use client";

import { useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function CloudinaryImageUpload({
  folder,
  onUploaded,
  currentUrl,
  onClear,
  multiple = false,
}: {
  folder: "artisans" | "profiles" | "portfolios" | "products" | "heritage" | "enquiries";
  onUploaded: (url: string) => void;
  currentUrl?: string;
  onClear?: () => void;
  multiple?: boolean;
}) {
  const { getIdToken } = useAuth();
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    setError("");

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(t.common.invalidFileType);
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(t.common.fileTooLarge);
        return;
      }
    }

    setUploading(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setError(t.common.authRequired);
        setUploading(false);
        return;
      }

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setProgressLabel(
          files.length > 1
            ? `${t.common.uploading} (${i + 1}/${files.length})`
            : t.common.uploading
        );

        const previewUrl = URL.createObjectURL(file);
        setLocalPreview(previewUrl);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", folder);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        URL.revokeObjectURL(previewUrl);
        setLocalPreview(null);

        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.ok || !uploadJson.data?.url) {
          setError(uploadJson?.error?.message || t.common.errorGeneric);
          break;
        }

        onUploaded(uploadJson.data.url);
      }
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setLocalPreview(null);
      setProgressLabel("");
      setUploading(false);
    }
  };

  const displayUrl = localPreview || currentUrl;

  return (
    <div className="space-y-2">
      {displayUrl ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt={t.artisans.uploadedPreviewAlt}
            className="h-32 w-32 rounded-md border border-[#dcd4c4] object-cover"
          />
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-md bg-[#1f211f]/60 text-xs font-medium text-[#fcfaf5]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
          {onClear && !uploading && (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -right-2 -top-2 h-7 w-7 rounded-full"
              onClick={onClear}
              aria-label={t.common.removeImage}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ) : (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-[#a65e45]/60 bg-[#fcfaf5] px-4 py-2.5 text-sm font-medium text-[#1f211f] hover:bg-[#ece6da]/70">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#a65e45]" />
          ) : (
            <Upload className="h-4 w-4 text-[#a65e45]" />
          )}
          <span>{uploading ? progressLabel || t.common.uploading : t.common.uploadImage}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={multiple}
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}
      {error && <p className="text-xs font-medium text-[#a82c24]">{error}</p>}
    </div>
  );
}
