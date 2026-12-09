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
}: {
  folder: "profiles" | "portfolios" | "heritage" | "enquiries";
  onUploaded: (url: string) => void;
  currentUrl?: string;
  onClear?: () => void;
}) {
  const { getIdToken } = useAuth();
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(t.common.invalidFileType);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t.common.fileTooLarge);
      return;
    }

    setUploading(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setError(t.common.authRequired);
        setUploading(false);
        return;
      }

      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          folder,
          fileType: file.type,
          fileSize: file.size,
        }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.ok) {
        setError(signJson?.error?.message || t.common.errorGeneric);
        setUploading(false);
        return;
      }

      const { cloudName, apiKey, timestamp, folder: signedFolder, signature } =
        signJson.data;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("folder", signedFolder);
      formData.append("signature", signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.secure_url) {
        setError(t.common.errorGeneric);
      } else {
        onUploaded(uploadJson.secure_url);
      }
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {currentUrl ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentUrl}
            alt="Uploaded preview"
            className="h-32 w-32 rounded-lg border border-[#e2d8c8] object-cover"
          />
          {onClear && (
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
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#9e4f28]/50 bg-[#faf7f2] px-4 py-2.5 text-sm font-medium text-[#1c2536] hover:bg-[#f2ece1]">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#9e4f28]" />
          ) : (
            <Upload className="h-4 w-4 text-[#9e4f28]" />
          )}
          <span>{uploading ? t.common.uploading : t.common.uploadImage}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}
      {error && <p className="text-xs font-medium text-[#b42318]">{error}</p>}
    </div>
  );
}
