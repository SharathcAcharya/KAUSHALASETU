import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { apiError, apiOk } from "@/lib/utils";
import { ensureIndexes, getCollections, type ProductDoc } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { AuthError, getOptionalAuth, verifyRequestAuth } from "@/lib/auth/server";
import { productCreateSchema } from "@/lib/validators/schemas";

export async function GET(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return apiOk({ products: [] });
  }

  const { searchParams } = new URL(req.url);
  const artisanId = searchParams.get("artisanId");
  const mine = searchParams.get("mine") === "true";

  try {
    const cols = await getCollections();
    const filter: Record<string, unknown> = { isActive: true };

    if (mine) {
      const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
      if (auth.user.role === "artisan") {
        const ownArtisan = await cols.artisans.findOne({ userId: auth.user._id });
        if (!ownArtisan?._id) return apiOk({ products: [] });
        filter.artisanId = ownArtisan._id;
      }
    } else if (artisanId && ObjectId.isValid(artisanId)) {
      const targetId = new ObjectId(artisanId);
      const targetArtisan = await cols.artisans.findOne({ _id: targetId });
      if (!targetArtisan) {
        return apiOk({ products: [] });
      }
      const isPublicApproved =
        targetArtisan.approvalStatus === "approved" &&
        targetArtisan.visibility === "public";

      if (!isPublicApproved) {
        const viewer = await getOptionalAuth(req);
        const canView =
          viewer &&
          (viewer.user.role === "admin" ||
            targetArtisan.userId.equals(viewer.user._id) ||
            (viewer.user.role === "coordinator" &&
              targetArtisan.managedByCoordinatorId?.equals(viewer.user._id)));
        if (!canView) {
          return apiOk({ products: [] });
        }
      }
      filter.artisanId = targetId;
    } else {
      // Public catalogue: strictly enforce approved & public artisans server-side
      const approvedArtisans = await cols.artisans
        .find({ approvalStatus: "approved", visibility: "public" })
        .project({ _id: 1 })
        .toArray();
      const approvedIds = approvedArtisans.map((a) => a._id);
      if (approvedIds.length === 0) {
        return apiOk({ products: [] });
      }
      filter.artisanId = { $in: approvedIds };
    }

    const products = await cols.products
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return apiOk({
      products: products.map((p) => ({
        ...p,
        _id: p._id?.toString(),
        artisanId: p.artisanId.toString(),
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error("[API /products GET]", err instanceof Error ? err.message : "Error");
    return apiError("DATABASE_ERROR", "Failed to load products.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyRequestAuth(req, ["artisan", "coordinator", "admin"]);
    const body = await req.json();
    const parsed = productCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please fill in all required product fields.",
        400,
        parsed.error.flatten()
      );
    }

    await ensureIndexes();
    const cols = await getCollections();
    const artisan = await cols.artisans.findOne({ userId: auth.user._id });
    if (!artisan?._id) {
      return apiError(
        "ARTISAN_PROFILE_REQUIRED",
        "Please complete your artisan profile before adding products.",
        400
      );
    }

    const now = new Date();
    const doc: ProductDoc = {
      artisanId: artisan._id,
      name: parsed.data.name,
      nameKn: parsed.data.nameKn || undefined,
      craftCategory: parsed.data.craftCategory,
      description: parsed.data.description,
      images: parsed.data.images,
      materialDetails: parsed.data.materialDetails || undefined,
      priceNote: parsed.data.priceNote || undefined,
      isCustomisable: parsed.data.isCustomisable,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const res = await cols.products.insertOne(doc);
    return apiOk(
      {
        product: {
          ...doc,
          _id: res.insertedId.toString(),
          artisanId: doc.artisanId.toString(),
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("INTERNAL_ERROR", "Failed to create product.", 500);
  }
}
