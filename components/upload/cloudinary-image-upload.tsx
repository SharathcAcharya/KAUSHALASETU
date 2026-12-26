"use client";

import { useState } from "react";
import { Upload, X, Loader2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

interface UploadApiResult {
  ok?: boolean;
  data?: { url?: string; publicId?: string };
  error?: { code?: string; message?: string };
}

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
  const { getIdToken, ensureSession } = useAuth();
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const mapUploadError = (status: number, code?: string): string => {
    if (status === 401) {
      if (code === "UNAUTHENTICATED") return t.common.authRequired;
      return t.common.sessionExpired;
    }
    if (status === 403) {
      if (code === "FORBIDDEN" || code === "ACCOUNT_DISABLED") {
        return t.common.permissionDenied;
      }
      return t.common.uploadFailed;
    }
    if (status === 413 || code === "FILE_TOO_LARGE") {
      return t.common.fileTooLarge;
    }
    if (code === "INVALID_FILE_TYPE" || code === "INVALID_IMAGE_CONTENT") {
      return t.common.invalidImage;
    }
    return t.common.uploadFailed;
  };

  const uploadSingleFile = async (
    file: File,
    initialToken: string
  ): Promise<{ res: Response; json: UploadApiResult | null }> => {
    const postWithToken = async (token: string) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      const json = (await res.json().catch(() => null)) as UploadApiResult | null;
      return { res, json };
    };

    const first = await postWithToken(initialToken);
    if (first.res.status !== 401) {
      return first;
    }

    // Retry once with backend session sync or force-refreshed ID token
    // so valid Email/Password and Google users recover seamlessly.
    const errCode = first.json?.error?.code;
    if (errCode === "USER_NOT_FOUND") {
      const synced = await ensureSession(true);
      if (synced?.token) {
        return postWithToken(synced.token);
      }
      return first;
    }

    if (errCode === "INVALID_TOKEN") {
      const refreshedToken = await getIdToken(true);
      if (refreshedToken) {
        return postWithToken(refreshedToken);
      }
    }

    return first;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    setError("");
    setSuccessMsg("");

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(t.common.invalidImage);
        return;
      }
      if (file.size <= 0) {
        setError(t.common.invalidImage);
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(t.common.fileTooLarge);
        return;
      }
    }

    setUploading(true);
    let activePreviewUrl: string | null = null;
    try {
      let token = await getIdToken();
      if (!token) {
        const synced = await ensureSession();
        token = synced?.token ?? null;
      }
      if (!token) {
        setError(t.common.authRequired);
        return;
      }

      let uploadedCount = 0;
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setProgressLabel(
          files.length > 1
            ? `${t.common.uploading} (${i + 1}/${files.length})`
            : t.common.uploading
        );

        activePreviewUrl = URL.createObjectURL(file);
        setLocalPreview(activePreviewUrl);

        const { res: uploadRes, json: uploadJson } = await uploadSingleFile(
          file,
          token
        );

        if (activePreviewUrl) {
          URL.revokeObjectURL(activePreviewUrl);
          activePreviewUrl = null;
        }
        setLocalPreview(null);

        if (!uploadRes.ok || !uploadJson?.ok || !uploadJson?.data?.url) {
          setError(mapUploadError(uploadRes.status, uploadJson?.error?.code));
          break;
        }

        onUploaded(uploadJson.data.url);
        uploadedCount += 1;
      }

      if (uploadedCount > 0 && uploadedCount === files.length) {
        setSuccessMsg(t.common.uploadSuccess);
      }
    } catch {
      setError(t.common.uploadFailed);
    } finally {
      if (activePreviewUrl) {
        URL.revokeObjectURL(activePreviewUrl);
      }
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
              onClick={() => {
                setSuccessMsg("");
                onClear();
              }}
              aria-label={t.common.removeImage}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ) : (
        <label
          className={`inline-flex min-h-11 items-center gap-2 rounded-md border border-dashed border-[#a65e45]/60 bg-[#fcfaf5] px-4 py-2.5 text-sm font-medium text-[#1f211f] ${
            uploading
              ? "opacity-70 cursor-not-allowed"
              : "cursor-pointer hover:bg-[#ece6da]/70"
          }`}
        >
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
      {error && (
        <p role="alert" className="text-xs font-medium text-[#a82c24]">
          {error}
        </p>
      )}
      {!error && successMsg && (
        <p className="inline-flex items-center gap-1 text-xs font-medium text-[#2c6848]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{successMsg}</span>
        </p>
      )}
    </div>
  );
}
