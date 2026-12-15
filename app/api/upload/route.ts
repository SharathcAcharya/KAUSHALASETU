import { NextRequest } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { checkDurableRateLimit } from "@/lib/rate-limit";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set([
  "artisans",
  "profiles",
  "portfolios",
  "products",
  "heritage",
  "enquiries",
]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function hasValidImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);
    const rl = await checkDurableRateLimit(
      req,
      "upload",
      25,
      60_000,
      auth.user._id.toString()
    );
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many uploads. Please wait a minute.", 429);
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return apiError(
        "CLOUDINARY_UNCONFIGURED",
        "Cloudinary upload credentials are not configured on the server.",
        503
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });

    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "portfolios");

    if (!ALLOWED_FOLDERS.has(folderRaw)) {
      return apiError("VALIDATION_ERROR", "Invalid upload folder.", 400);
    }

    // Restrict artisan-only folders (products, heritage) to artisan/coordinator/admin roles
    if (
      (folderRaw === "products" || folderRaw === "heritage") &&
      !["artisan", "coordinator", "admin"].includes(auth.user.role)
    ) {
      return apiError(
        "FORBIDDEN",
        "Only artisans, coordinators, or administrators can upload to this folder.",
        403
      );
    }

    if (!(file instanceof File)) {
      return apiError("VALIDATION_ERROR", "No image file provided.", 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return apiError(
        "INVALID_FILE_TYPE",
        "Only JPEG, PNG, or WebP images are allowed.",
        400
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return apiError(
        "FILE_TOO_LARGE",
        "Image must be between 1 byte and 5 MB.",
        400
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!hasValidImageMagicBytes(buffer, file.type)) {
      return apiError(
        "INVALID_IMAGE_CONTENT",
        "File content does not match a valid JPEG, PNG, or WebP image.",
        400
      );
    }

    const targetFolder = `kaushalasetu/${folderRaw}/${auth.user._id.toString()}`;

    const uploaded = await new Promise<{
      secure_url: string;
      public_id: string;
      width: number;
      height: number;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: "image",
        },
        (err, result) => {
          if (err || !result) {
            reject(err || new Error("Cloudinary upload failed"));
          } else {
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
              width: result.width,
              height: result.height,
            });
          }
        }
      );
      stream.end(buffer);
    });

    return apiOk(
      {
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        width: uploaded.width,
        height: uploaded.height,
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /upload POST]", err instanceof Error ? err.message : "Error");
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : "Could not upload image. Please try again.";
    const status =
      err && typeof err === "object" && "http_code" in err
        ? Number((err as { http_code: unknown }).http_code) || 500
        : 500;
    const code =
      status === 403 ? "CLOUDINARY_PERMISSION_DENIED" : "UPLOAD_ERROR";
    const friendlyMsg =
      status === 403
        ? "Cloudinary API key in .env lacks upload ('create') permission. Generate a full Programmable Media API key in Cloudinary Console -> Settings -> Access Keys."
        : msg;
    return apiError(code, friendlyMsg, status);
  }
}
