import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import {
  ensureIndexes,
  getCollections,
  type HeritageDesignDoc,
} from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_HERITAGE } from "@/lib/db/seed-data";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { heritageCreateSchema } from "@/lib/validators/schemas";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();
  const tag = (searchParams.get("tag") || "").trim().toLowerCase();
  const scope = searchParams.get("scope") || "public"; // "public" | "manage"
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") || "12")));

  if (!isDatabaseConfigured()) {
    const filtered = SAMPLE_HERITAGE.filter((h) => {
      if (category && h.craftCategory !== category) return false;
      if (tag && !h.tags.some((t) => t.toLowerCase() === tag)) return false;
      if (q) {
        const hay = `${h.title} ${h.titleKn ?? ""} ${h.description} ${h.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).map((h, i) => ({
      ...h,
      _id: `sample-heritage-${i + 1}`,
      createdBy: h.createdBy.toString(),
    }));

    return apiOk({ designs: filtered, total: filtered.length, page: 1, isFallback: true });
  }

  try {
    const cols = await getCollections();
    const filter: Record<string, unknown> = { isArchived: false };

    if (scope === "manage") {
      const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
      if (auth.user.role === "artisan") {
        filter.createdBy = auth.user._id;
      } else if (auth.user.role === "coordinator") {
        const managed = await cols.artisans
          .find({ managedByCoordinatorId: auth.user._id })
          .project({ userId: 1 })
          .toArray();
        const managedUserIds = managed.map((m) => m.userId);
        filter.$or = [
          { createdBy: auth.user._id },
          { createdBy: { $in: managedUserIds } },
        ];
      }
      // admin sees all non-archived in manage scope
    } else {
      // Strict public privacy filter
      filter.visibility = "public";
      filter.approvalStatus = "approved";
      filter.containsSensitiveInfo = false;
    }

    if (category) filter.craftCategory = category;
    if (tag) filter.tags = tag;
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$and = [
        ...(Array.isArray(filter.$and) ? (filter.$and as unknown[]) : []),
        {
          $or: [
            { title: regex },
            { titleKn: regex },
            { description: regex },
            { designCode: regex },
            { tags: regex },
          ],
        },
      ];
    }

    const total = await cols.heritageDesigns.countDocuments(filter);
    const designs = await cols.heritageDesigns
      .find(filter)
      .sort({ isSample: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    return apiOk({
      designs: designs.map((d) => ({
        ...d,
        _id: d._id?.toString(),
        createdBy: d.createdBy.toString(),
        artisanId: d.artisanId?.toString(),
      })),
      total,
      page,
      isFallback: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("DATABASE_ERROR", "Failed to load heritage records.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const body = await req.json();
    const parsed = heritageCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check all required heritage design fields.",
        400,
        parsed.error.flatten()
      );
    }

    await ensureIndexes();
    const cols = await getCollections();
    const now = new Date();
    const data = parsed.data;

    const suffix = Math.floor(1000 + Math.random() * 9000);
    const designCode = `KS-HER-${suffix}`;

    let artisanObjectId: ObjectId | undefined;
    let isUnapprovedArtisan = false;
    if (data.artisanId && ObjectId.isValid(data.artisanId)) {
      artisanObjectId = new ObjectId(data.artisanId);
    } else {
      const ownArtisan = await cols.artisans.findOne({ userId: auth.user._id });
      if (ownArtisan?._id) {
        artisanObjectId = ownArtisan._id;
        if (auth.user.role === "artisan" && ownArtisan.approvalStatus !== "approved") {
          isUnapprovedArtisan = true;
        }
      } else if (auth.user.role === "artisan") {
        isUnapprovedArtisan = true;
      }
    }

    // Never allow public visibility if sensitive info is flagged OR artisan is pending approval
    const safeVisibility =
      data.containsSensitiveInfo || isUnapprovedArtisan ? "private" : data.visibility;
    const approvalStatus =
      safeVisibility === "public" && auth.user.role === "admin"
        ? "approved"
        : data.submitForReview || safeVisibility === "public"
        ? "pending_review"
        : "draft";

    const doc: HeritageDesignDoc = {
      designCode,
      artisanId: artisanObjectId,
      createdBy: auth.user._id,
      title: data.title,
      titleKn: data.titleKn,
      craftCategory: data.craftCategory,
      description: data.description,
      photos: data.photos,
      attribution: data.attribution,
      approximateYear: data.approximateYear,
      notebookReference: data.notebookReference,
      materialsOrDetails: data.materialsOrDetails,
      tags: data.tags.map((t) => t.toLowerCase()),
      visibility: safeVisibility,
      approvalStatus,
      containsSensitiveInfo: data.containsSensitiveInfo,
      redactionNotes: data.redactionNotes,
      auditTrail: [
        {
          action: "created",
          actorId: auth.user._id,
          actorRole: auth.user.role,
          at: now,
        },
      ],
      isArchived: false,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    const res = await cols.heritageDesigns.insertOne(doc);

    return apiOk(
      {
        design: {
          ...doc,
          _id: res.insertedId.toString(),
          createdBy: doc.createdBy.toString(),
          artisanId: doc.artisanId?.toString(),
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to create heritage record.", 500);
  }
}

export { getOptionalAuth };
