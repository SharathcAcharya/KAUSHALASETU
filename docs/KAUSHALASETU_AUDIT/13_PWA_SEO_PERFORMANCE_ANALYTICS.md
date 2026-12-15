# 13 — PWA, SEO, Performance & Analytics Audit

## 1. Progressive Web App (PWA) Implementation
- **Manifest (`app/manifest.ts`, verified HTTP `200` on live `/manifest.webmanifest`):**
  - `name`, `short_name` (`KaushalaSetu`), Kannada `description`, `start_url: "/"`, `display: "standalone"`, `orientation: "portrait-primary"`, `theme_color: "#A98445"`, `background_color: "#F5F1E8"`, and 3 PNG icons (`192x192`, `512x512`, `maskable 512x512`).
- **Service Worker (`public/sw.js`, verified HTTP `200` on live `/sw.js`):**
  - `CACHE_NAME = "kaushalasetu-static-v2"`.
  - Pre-caches `/offline`, `/brand/kaushalasetu-emblem.png`, `/icons/icon-192x192.png`, `/icons/icon-512x512.png`.
  - Excludes `/api/`, `/dashboard`, `/login`, and `/_next/` dev chunks cleanly (preventing stale auth/API caching).
  - Network-first navigation handler falls back to `/offline`.
  - Stale-while-revalidate for `/icons/*`, `/brand/*`, `/journey/*`.
  - Registers via `OnlineStatus` (`components/pwa/online-status.tsx#L19-L39`), includes update banner + `SKIP_WAITING` listener.
- **Install Prompt (`components/pwa/install-prompt.tsx`):** Captures `beforeinstallprompt` + displays iOS Safari hint banner (`sessionStorage` dismiss persistence).
- **Gap:** Pre-cache in `public/sw.js` does not handle non-200 failure gracefully if an icon is missing (`cache.addAll` rejects atomically), and runtime mobile/desktop PWA installability score via Lighthouse is `NOT VERIFIED / EXTERNAL ACCESS REQUIRED` (Lighthouse CLI not run in this audit).

## 2. SEO & Metadata Readiness
- **Configured (`app/layout.tsx#L42-L69`):** `metadataBase`, Kannada+English `title` (`ಕೌಶಲಸೇತು | KaushalaSetu`), `description`, OpenGraph & Twitter cards referencing `/brand/kaushalasetu-logo.png`, plus `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`.
- **Missing SEO Essentials:**
  1. **`robots.txt` (`NOT IMPLEMENTED`, verified HTTP `404` locally & live):** Search crawlers receive 404 for `/robots.txt` (including no `Disallow: /dashboard/` rule).
  2. **`sitemap.xml` (`NOT IMPLEMENTED`, verified HTTP `404` locally & live):** Dynamic artisan (`/artisans/[id]`) and public heritage (`/heritage/[id]`) pages are not indexed via XML sitemap.
  3. **Client-Side Data Rendering (`"use client"` on `/`, `/artisans`, `/artisans/[id]`, `/heritage`, `/heritage/[id]`):** Every page fetches data in `useEffect` after mount! Googlebot/social previews inspecting `/artisans/[id]` or `/heritage/[id]` receive generic SSR HTML (`"Loading..."`) with no per-artisan `<title>`, OpenGraph meta tags, or JSON-LD structured data!
  4. **OG Image Bloat:** `/brand/kaushalasetu-logo.png` is `2.0 MB` (`2005.2 KB`), which exceeds recommended `< 1 MB` crawler preview thresholds for WhatsApp/Telegram sharing.

## 3. Performance Observations
- **Heavy Static Media Footprint:** `~12.6 MB` in `public/brand/` + `public/journey/` (`hero-craft.jpg` + 11 journey JPEGs at `650–923 KB` each, plus `2.0 MB` full PNG logo).
- **`<img>` Bypassing `next/image`:** Artisan portfolio, profile, and product images render raw `<img>` tags rather than `next/image`, missing responsive `srcSet`/WebP/AVIF automatic optimization from Cloudinary.
- **`next.config.ts` Experimental Flags (`#L34-L35`):** `cacheComponents: true` and `partialPrefetching: true` are enabled alongside Node 24/Next 16.5.0; dynamic `"use client"` pages don't benefit from server component streaming for catalog content.
- **Core Web Vitals Measurements:** Real LCP/INP/CLS telemetry not measured in Lighthouse/production (`NOT VERIFIED / EXTERNAL ACCESS REQUIRED`).

## 4. Analytics & Speed Insights (`@vercel/analytics` & `@vercel/speed-insights`)
- **Local Code (`app/layout.tsx#L16-L17,L89-L90`):** Correctly mounts global `<Analytics />` (`@vercel/analytics/next` `^2.0.1`) and `<SpeedInsights />` (`@vercel/speed-insights/next` `^2.1.1`) once inside `RootLayout`. Zero PII or custom sensitive events are passed.
- **Live Production Verification (`https://kaushalasetu.vercel.app/`):** HTML response probe confirmed `_vercel/insights` = `False` and `_vercel/speed-insights` = `False`! Either commit `82ad922` has not yet been deployed to live Vercel, OR Web Analytics / Speed Insights is not enabled in the Vercel project dashboard.
- **Actual Incoming Analytics/Vitals Data:** Cannot be viewed without access to the Vercel project dashboard (`NOT VERIFIED / EXTERNAL ACCESS REQUIRED`).
