import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/utils";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_HERITAGE } from "@/lib/db/seed-data";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { canAccessManagedHeritage } from "@/lib/auth/privacy";
import { createNotification } from "@/lib/notifications";

const heritagePatchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  titleKn: z.string().trim().max(160).optional(),
  craftCategory: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(5).max(3000).optional(),
  attribution: z.string().trim().min(2).max(160).optional(),
  approximateYear: z.string().trim().max(40).optional(),
  notebookReference: z.string().trim().max(160).optional(),
  materialsOrDetails: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  photos: z
    .array(
      z.object({
        url: z.string().url(),
        caption: z.string().max(200).optional(),
        isRedacted: z.boolean().optional(),
      })
    )
    .max(12)
    .optional(),
  containsSensitiveInfo: z.boolean().optional(),
  redactionNotes: z.string().trim().max(500).optional(),
  visibility: z.enum(["private", "public"]).optional(),
  approvalStatus: z.enum(["draft", "pending_review", "approved"]).optional(),
  adminFeedback: z.string().trim().max(500).optional(),
  submitForReview: z.boolean().optional(),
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
      let managedIds = new Set<string>();
      if (auth && auth.user.role === "coordinator") {
        const managed = await cols.artisans
          .find({ managedByCoordinatorId: auth.user._id })
          .project({ _id: 1 })
          .toArray();
        managedIds = new Set(managed.map((m) => m._id.toString()));
      }
      const canView =
        auth !== null && canAccessManagedHeritage(doc, auth, managedIds);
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

    let managedIds = new Set<string>();
    if (auth.user.role === "coordinator") {
      const managed = await cols.artisans
        .find({ managedByCoordinatorId: auth.user._id })
        .project({ _id: 1 })
        .toArray();
      managedIds = new Set(managed.map((m) => m._id.toString()));
    }

    if (!canAccessManagedHeritage(existing, auth, managedIds)) {
      return apiError("FORBIDDEN", "Not authorised to modify this record.", 403);
    }
    const isAdmin = auth.user.role === "admin";

    const body = await req.json();
    const parsed = heritagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid update payload.", 400);
    }

    const data = parsed.data;
    const nextSensitive =
      data.containsSensitiveInfo ?? existing.containsSensitiveInfo;

    if (
      (data.visibility === "public" ||
        data.approvalStatus === "approved" ||
        data.submitForReview) &&
      nextSensitive
    ) {
      return apiError(
        "SENSITIVE_DATA_BLOCK",
        "Cannot make record public or submit for public review while sensitive customer or financial info is still flagged.",
        400
      );
    }

    const now = new Date();
    const update: Record<string, unknown> = { updatedAt: now };
    if (data.title !== undefined) update.title = data.title;
    if (data.titleKn !== undefined) update.titleKn = data.titleKn;
    if (data.craftCategory !== undefined) update.craftCategory = data.craftCategory;
    if (data.description !== undefined) update.description = data.description;
    if (data.attribution !== undefined) update.attribution = data.attribution;
    if (data.approximateYear !== undefined) update.approximateYear = data.approximateYear;
    if (data.notebookReference !== undefined) update.notebookReference = data.notebookReference;
    if (data.materialsOrDetails !== undefined) update.materialsOrDetails = data.materialsOrDetails;
    if (data.tags !== undefined) update.tags = data.tags.map((t) => t.toLowerCase());
    if (data.photos !== undefined) update.photos = data.photos;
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

    if (data.adminFeedback !== undefined) {
      if (!isAdmin) {
        return apiError("FORBIDDEN", "Only administrators can add review feedback.", 403);
      }
      update.adminFeedback = data.adminFeedback;
    }

    if (data.submitForReview && !nextSensitive) {
      update.approvalStatus = "pending_review";
    }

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

    const auditAction =
      data.approvalStatus === "approved"
        ? "approved"
        : data.isArchived
        ? "archived"
        : data.submitForReview
        ? "submitted_for_review"
        : data.containsSensitiveInfo === false
        ? "marked_redacted"
        : "edited";

    await cols.heritageDesigns.updateOne(
      { _id: existing._id },
      {
        $set: update,
        $push: {
          auditTrail: {
            action: auditAction,
            actorId: auth.user._id,
            actorRole: auth.user.role,
            ...(data.adminFeedback ? { note: data.adminFeedback } : {}),
            at: now,
          },
        },
      }
    );

    if (
      isAdmin &&
      (data.approvalStatus === "approved" || data.adminFeedback) &&
      !existing.createdBy.equals(auth.user._id)
    ) {
      const approved = data.approvalStatus === "approved";
      await createNotification({
        userId: existing.createdBy,
        type: "heritage_review",
        titleKn: approved
          ? "ಪರಂಪರೆ ದಾಖಲೆ ಅನುಮೋದಿತವಾಗಿದೆ"
          : "ಪರಂಪರೆ ದಾಖಲೆಯ ಕುರಿತು ಸೂಚನೆ",
        titleEn: approved
          ? "Heritage Record Approved"
          : "Heritage Record Feedback",
        messageKn: approved
          ? `${existing.designCode} ಈಗ ಸಾರ್ವಜನಿಕ ಪರಂಪರೆ ಭಂಡಾರದಲ್ಲಿ ಪ್ರಕಟವಾಗಿದೆ.`
          : `${existing.designCode}: ${data.adminFeedback || "ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ."}`,
        messageEn: approved
          ? `${existing.designCode} is now published in the public Heritage Vault.`
          : `${existing.designCode}: ${data.adminFeedback || "Please review."}`,
        link: `/heritage/${existing._id.toString()}`,
      });
    }

    return apiOk({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to update heritage record.", 500);
  }
}
