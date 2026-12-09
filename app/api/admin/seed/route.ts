import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/utils";
import { AuthError, verifyRequestAuth } from "@/lib/auth/server";
import { ensureIndexes, getCollections } from "@/lib/db/collections";
import {
  SAMPLE_ARTISANS,
  SAMPLE_CATEGORIES,
  SAMPLE_HERITAGE,
} from "@/lib/db/seed-data";

export async function POST(req: NextRequest) {
  try {
    await verifyRequestAuth(req, ["admin"]);
    await ensureIndexes();
    const cols = await getCollections();

    // Upsert craft categories
    for (const cat of SAMPLE_CATEGORIES) {
      await cols.craftCategories.updateOne(
        { slug: cat.slug },
        { $setOnInsert: cat },
        { upsert: true }
      );
    }

    // Insert sample artisans if not already seeded
    const existingSampleArtisans = await cols.artisans.countDocuments({
      isSample: true,
    });
    if (existingSampleArtisans === 0) {
      await cols.artisans.insertMany(SAMPLE_ARTISANS);
    }

    // Insert sample heritage designs idempotently by designCode
    for (const h of SAMPLE_HERITAGE) {
      await cols.heritageDesigns.updateOne(
        { designCode: h.designCode },
        { $setOnInsert: h },
        { upsert: true }
      );
    }

    return apiOk({ seeded: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("SEED_ERROR", "Failed to seed sample data.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await verifyRequestAuth(req, ["admin"]);
    const cols = await getCollections();
    const [aRes, hRes, eRes, oRes] = await Promise.all([
      cols.artisans.deleteMany({ isSample: true }),
      cols.heritageDesigns.deleteMany({ isSample: true }),
      cols.enquiries.deleteMany({ isSample: true }),
      cols.orders.deleteMany({ isSample: true }),
    ]);

    return apiOk({
      removed: {
        artisans: aRes.deletedCount,
        heritage: hRes.deletedCount,
        enquiries: eRes.deletedCount,
        orders: oRes.deletedCount,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    return apiError("SEED_ERROR", "Failed to remove sample data.", 500);
  }
}
