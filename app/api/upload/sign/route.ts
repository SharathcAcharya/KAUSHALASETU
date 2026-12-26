import { NextRequest } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const signSchema = z.object({
  folder: z.enum(["artisans", "profiles", "portfolios", "products", "heritage", "enquiries"]),
  fileType: z.enum(ALLOWED_TYPES),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req);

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

    const body = await req.json();
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Invalid file metadata. Only JPEG, PNG, or WebP up to 5MB are allowed.",
        400,
        parsed.error.flatten()
      );
    }

    if (
      (parsed.data.folder === "heritage" || parsed.data.folder === "products") &&
      !["artisan", "coordinator", "admin"].includes(auth.user.role)
    ) {
      return apiError(
        "FORBIDDEN",
        "Only artisans, coordinators, or administrators can upload to this folder.",
        403
      );
    }

    const timestamp = Math.round(Date.now() / 1000);
    const folder = `kaushalasetu/${parsed.data.folder}/${auth.user._id.toString()}`;

    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      apiSecret
    );

    return apiOk({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
      maxFileSize: MAX_FILE_SIZE_BYTES,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("UPLOAD_SIGN_ERROR", "Could not generate upload signature.", 500);
  }
}
