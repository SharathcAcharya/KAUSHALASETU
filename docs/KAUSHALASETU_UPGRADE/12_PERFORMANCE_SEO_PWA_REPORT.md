# Phase G — Performance, SEO & PWA Report (`12_PERFORMANCE_SEO_PWA_REPORT.md`)

## 1. SEO Routes & Cleanup
- **[app/robots.ts](file:///d:/Projects/KAUSHALASETU/app/robots.ts):** Added crawler directives allowing `/`, `/artisans`, `/heritage`, `/enquiries/new`, `/register` and disallowing `/dashboard/`, `/api/`, `/login`, linking to `sitemap.xml`.
- **[app/sitemap.ts](file:///d:/Projects/KAUSHALASETU/app/sitemap.ts):** Dynamically indexes static public routes plus approved public artisans (`/artisans/[id]`) and approved non-sensitive public heritage items (`/heritage/[id]`) from MongoDB Atlas cleanly with error fallback.
- **Removed Dead Dependencies & Starter Assets:** Removed unused `three` and `@types/three` from `package.json`, and deleted `5` unused starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) from `public/`.

## 2. PWA Caching Safety Verification ([public/sw.js](file:///d:/Projects/KAUSHALASETU/public/sw.js), [app/manifest.ts](file:///d:/Projects/KAUSHALASETU/app/manifest.ts))
- Service worker explicitly bypasses `/api/`, `/dashboard`, and `/login` so authenticated responses, user PII, Firebase ID tokens, and private Heritage Vault data are **never cached** in CacheStorage.
- Precaches only static assets (`/offline`, `/brand/kaushalasetu-emblem.png`, `/icons/*`) with network-first navigation fallback to `/offline`.

## 3. Known Remaining Media & Analytics Observations
- **Media Size Optimization Note:** Existing `public/brand/kaushalasetu-logo.png` (`2.0 MB`) and `public/journey/*.jpg` (`650–920 KB` each) remain high-resolution raster sources served cleanly through Next.js `<Image />` optimization (`next/image` resizes on demand via `/_next/image`); secondary artisan card thumbnails still use `<img>` on dynamic Cloudinary URLs.
- **Vercel Analytics & Speed Insights (`@vercel/analytics` / `@vercel/speed-insights`):** Mounted globally once in `app/layout.tsx` (`zero` PII emitted). Live collection confirmation requires Vercel Project Dashboard access after deployment (`NOT VERIFIED / EXTERNAL ACCESS REQUIRED`).
