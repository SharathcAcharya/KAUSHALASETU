import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://kaushalasetu.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/artisans", "/heritage", "/enquiries/new", "/register"],
        disallow: ["/dashboard/", "/api/", "/login"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
