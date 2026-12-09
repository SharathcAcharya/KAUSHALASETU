import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/utils";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_HERITAGE } from "@/lib/db/seed-data";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";

const heritagePatchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  titleKn: z.string().trim().max(160).optional(),
  description: z.string().trim().min(5).max(3000).optional(),
  containsSensitiveInfo: z.boolean().optional(),
  redactionNotes: z.string().trim().max(500).optional(),
  visibility: z.enum(["private", "public"]).optional(),
  approvalStatus: z.enum(["draft", "pending_review", "approved"]).optional(),
  isArchived: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (id.startsWith("sample-heritage-")) {
    const idx = Number(id.replace("sample-heritage-", "")) - 1;
    const sample = SAMPLE_HERITAGE[idx];
    if (!sample) return apiError("NOT_FOUND", "Heritage record not found.", 404);
    return apiOk({
      design: { ...sample, _id: id, createdBy: sample.createdBy.toString() },
      isFallback: true,
    });
  }

  if (!isDatabaseConfigured()) {
    return apiError("SERVICE_UNCONFIGURED", "Database not configured.", 503);
  }

  if (!ObjectId.isValid(id)) {
    return apiError("INVALID_ID", "Invalid heritage record ID.", 400);
  }

  try {
    const cols = await getCollections();
    const doc = await cols.heritageDesigns.findOne({ _id: new ObjectId(id) });
    if (!doc) {
      return apiError("NOT_FOUND", "Heritage record not found.", 404);
    }

    const isPubliclyVisible =
      doc.visibility === "public" &&
      doc.approvalStatus === "approved" &&
      !doc.containsSensitiveInfo &&
      !doc.isArchived;

    if (!isPubliclyVisible) {
      const auth = await getOptionalAuth(req);
      const canView =
        auth &&
        (auth.user.role === "admin" ||
          auth.user.role === "coordinator" ||
          doc.createdBy.equals(auth.user._id));
      if (!canView) {
        return apiError(
          "FORBIDDEN",
          "This heritage record is private and requires authorisation.",
          403
        );
      }
    }

    return apiOk({
      design: {
        ...doc,
        _id: doc._id?.toString(),
        createdBy: doc.createdBy.toString(),
        artisanId: doc.artisanId?.toString(),
      },
    });
  } catch {
    return apiError("DATABASE_ERROR", "Failed to load heritage record.", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return apiError("INVALID_ID", "Invalid heritage record ID.", 400);
    }

    const cols = await getCollections();
    const existing = await cols.heritageDesigns.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return apiError("NOT_FOUND", "Heritage record not found.", 404);
    }

    const isOwner = existing.createdBy.equals(auth.user._id);
    const isAdmin = auth.user.role === "admin";
    const isCoordinator = auth.user.role === "coordinator";

    if (!isOwner && !isAdmin && !isCoordinator) {
      return apiError("FORBIDDEN", "Not authorised to modify this record.", 403);
    }

    const body = await req.json();
    const parsed = heritagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid update payload.", 400);
    }

    const data = parsed.data;
    const nextSensitive =
      data.containsSensitiveInfo ?? existing.containsSensitiveInfo;

    if (
      (data.visibility === "public" || data.approvalStatus === "approved") &&
      nextSensitive
    ) {
      return apiError(
        "SENSITIVE_DATA_BLOCK",
        "Cannot make record public while sensitive customer or financial info is still flagged.",
        400
      );
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (data.title !== undefined) update.title = data.title;
    if (data.titleKn !== undefined) update.titleKn = data.titleKn;
    if (data.description !== undefined) update.description = data.description;
    if (data.containsSensitiveInfo !== undefined) {
      update.containsSensitiveInfo = data.containsSensitiveInfo;
      if (data.containsSensitiveInfo) {
        update.visibility = "private";
        update.approvalStatus = "draft";
      }
    }
    if (data.redactionNotes !== undefined) {
      update.redactionNotes = data.redactionNotes;
    }
    if (data.isArchived !== undefined) update.isArchived = data.isArchived;

    if (data.visibility !== undefined && !nextSensitive) {
      update.visibility = data.visibility;
      if (data.visibility === "public" && !isAdmin) {
        update.approvalStatus = "pending_review";
      }
    }

    // Only admin can set approvalStatus to "approved"
    if (data.approvalStatus !== undefined) {
      if (data.approvalStatus === "approved" && !isAdmin) {
        return apiError(
          "FORBIDDEN",
          "Only administrators can approve heritage records for public display.",
          403
        );
      }
      update.approvalStatus = data.approvalStatus;
    }

    await cols.heritageDesigns.updateOne({ _id: existing._id }, { $set: update });
    return apiOk({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update heritage record.", 500);
  }
}
