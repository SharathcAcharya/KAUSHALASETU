import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_ARTISANS } from "@/lib/db/seed-data";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { sanitizeArtisanForViewer } from "@/lib/auth/privacy";
import { createNotification } from "@/lib/notifications";
import { z } from "zod";

const patchAdminSchema = z.object({
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  managedByCoordinatorId: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (id.startsWith("sample-artisan-")) {
    const idx = Number(id.replace("sample-artisan-", "")) - 1;
    const sample = SAMPLE_ARTISANS[idx];
    if (!sample) return apiError("NOT_FOUND", "Artisan not found.", 404);
    return apiOk({
      artisan: { ...sample, _id: id, userId: sample.userId.toString() },
      heritage: [],
      isFallback: true,
    });
  }

  if (!isDatabaseConfigured()) {
    return apiError("SERVICE_UNCONFIGURED", "Database not configured.", 503);
  }

  if (!ObjectId.isValid(id)) {
    return apiError("INVALID_ID", "Invalid artisan ID.", 400);
  }

  try {
    const cols = await getCollections();
    const artisan = await cols.artisans.findOne({ _id: new ObjectId(id) });
    if (!artisan) {
      return apiError("NOT_FOUND", "Artisan not found.", 404);
    }

    const viewer = await getOptionalAuth(req);
    const isPublic =
      artisan.visibility === "public" && artisan.approvalStatus === "approved";
    const isPrivileged = Boolean(
      viewer &&
        (viewer.user.role === "admin" ||
          artisan.userId.equals(viewer.user._id) ||
          (viewer.user.role === "coordinator" &&
            artisan.managedByCoordinatorId?.equals(viewer.user._id)))
    );

    if (!isPublic && !isPrivileged) {
      return apiError("FORBIDDEN", "This artisan profile is private.", 403);
    }

    const [heritage, products] = await Promise.all([
      cols.heritageDesigns
        .find({
          artisanId: artisan._id,
          visibility: "public",
          approvalStatus: "approved",
          containsSensitiveInfo: false,
          isArchived: false,
        })
        .sort({ updatedAt: -1 })
        .limit(12)
        .toArray(),
      isPublic || isPrivileged
        ? cols.products
            .find({ artisanId: artisan._id, isActive: true })
            .sort({ createdAt: -1 })
            .limit(24)
            .toArray()
        : Promise.resolve([]),
    ]);

    const safeArtisan = sanitizeArtisanForViewer(artisan, viewer);

    return apiOk({
      artisan: {
        ...safeArtisan,
        _id: safeArtisan._id?.toString(),
        userId: safeArtisan.userId.toString(),
      },
      heritage: heritage.map((h) => ({
        ...h,
        _id: h._id?.toString(),
        createdBy: h.createdBy.toString(),
      })),
      products: products.map((p) => ({
        ...p,
        _id: p._id?.toString(),
        artisanId: p.artisanId.toString(),
      })),
    });
  } catch {
    return apiError("DATABASE_ERROR", "Failed to load artisan profile.", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["admin"]);
    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid artisan ID.", 400);
    }

    const body = await req.json();
    const parsed = patchAdminSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid update payload.", 400);
    }

    const cols = await getCollections();
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.approvalStatus) {
      update.approvalStatus = parsed.data.approvalStatus;
    }
    if (
      parsed.data.managedByCoordinatorId &&
      ObjectId.isValid(parsed.data.managedByCoordinatorId)
    ) {
      update.managedByCoordinatorId = new ObjectId(
        parsed.data.managedByCoordinatorId
      );
    }

    const targetArtisan = await cols.artisans.findOne({ _id: new ObjectId(id) });
    if (!targetArtisan) {
      return apiError("NOT_FOUND", "Artisan not found.", 404);
    }

    await cols.artisans.updateOne({ _id: targetArtisan._id }, { $set: update });

    if (parsed.data.approvalStatus && targetArtisan.userId) {
      const approved = parsed.data.approvalStatus === "approved";
      await createNotification({
        userId: targetArtisan.userId,
        type: "artisan_approval",
        titleKn: approved
          ? "ನಿಮ್ಮ ಕುಶಲಕರ್ಮಿ ಪ್ರೊಫೈಲ್ ಅನುಮೋದಿತವಾಗಿದೆ"
          : "ಪ್ರೊಫೈಲ್ ಪರಿಶೀಲನೆ ಅಗತ್ಯವಿದೆ",
        titleEn: approved
          ? "Your Artisan Profile Is Approved"
          : "Artisan Profile Update Needed",
        messageKn: approved
          ? "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಈಗ ಸಾರ್ವಜನಿಕ ಪಟ್ಟಿಯಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ ಮತ್ತು ಆರ್ಡರ್‌ಗಳನ್ನು ಸ್ವೀಕರಿಸಬಹುದು."
          : "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಕುಶಲಕರ್ಮಿ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ನವೀಕರಿಸಿ.",
        messageEn: approved
          ? "Your profile is now live in the public directory and unlocked for orders."
          : "Please review and update your artisan profile details.",
        link: "/dashboard/artisan",
      });
    }

    return apiOk({ updated: true, by: auth.user._id.toString() });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update artisan.", 500);
  }
}
