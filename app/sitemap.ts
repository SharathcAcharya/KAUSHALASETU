import type { MetadataRoute } from "next";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://kaushalasetu.vercel.app";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/artisans`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/heritage`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/enquiries/new`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/register`, changeFrequency: "monthly", priority: 0.7 },
  ];

  if (!isDatabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const cols = await getCollections();
    const [artisans, heritage] = await Promise.all([
      cols.artisans
        .find(
          { visibility: "public", approvalStatus: "approved" },
          { projection: { _id: 1, updatedAt: 1 } }
        )
        .limit(200)
        .toArray(),
      cols.heritageDesigns
        .find(
          {
            visibility: "public",
            approvalStatus: "approved",
            containsSensitiveInfo: false,
            isArchived: false,
          },
          { projection: { _id: 1, updatedAt: 1 } }
        )
        .limit(200)
        .toArray(),
    ]);

    const dynamicArtisans: MetadataRoute.Sitemap = artisans.map((a) => ({
      url: `${baseUrl}/artisans/${a._id.toString()}`,
      lastModified: a.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const dynamicHeritage: MetadataRoute.Sitemap = heritage.map((h) => ({
      url: `${baseUrl}/heritage/${h._id.toString()}`,
      lastModified: h.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...dynamicArtisans, ...dynamicHeritage];
  } catch {
    return staticRoutes;
  }
}
