import { apiOk } from "@/lib/utils";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { SAMPLE_CATEGORIES } from "@/lib/db/seed-data";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return apiOk({ categories: SAMPLE_CATEGORIES, isFallback: true });
  }

  try {
    const cols = await getCollections();
    const categories = await cols.craftCategories
      .find({ isActive: true })
      .sort({ sortOrder: 1 })
      .toArray();

    if (categories.length === 0) {
      return apiOk({ categories: SAMPLE_CATEGORIES, isFallback: true });
    }

    return apiOk({ categories, isFallback: false });
  } catch {
    return apiOk({ categories: SAMPLE_CATEGORIES, isFallback: true });
  }
}
