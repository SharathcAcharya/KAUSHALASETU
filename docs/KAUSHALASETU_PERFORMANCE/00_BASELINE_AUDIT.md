# KaushalaSetu — Performance Baseline Audit

**Date:** 2026-12-15  
**Framework:** Next.js `16.5.0` (Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`  
**Reported Live Vercel Desktop RES:** `82` (provided by project owner; live Vercel Speed Insights dashboard not directly accessible from local environment)  
**Target:** Desktop RES `>= 90`, Mobile RES `>= 90`, FCP `<= 1.8s`, LCP `<= 2.5s`, INP `<= 200ms`, CLS `<= 0.1`

---

## 1. Local Production Baseline (`next start`, Chrome Headless)

Measured via Playwright + `PerformanceObserver` against the unmodified production build (`npm run build` → `next start`):

| Route | Viewport | FCP (ms) | LCP (ms) | CLS | TTFB (ms) | Long Tasks | Image Transfer (KB) | Font Transfer (KB) | LCP Element |
|---|---|---:|---:|---:|---:|---|---:|---:|---|
| `/` | `1440×900` (Desktop) | 352 | 368 | 0.0001 | 9 | `[100ms]` | **370.6 KB** | **218.4 KB** | `IMG hero-craft.jpg` |
| `/` | `390×844` (Mobile) | 248 | 248 | 0.0000 | 6 | `[54ms]` | **297.6 KB** | **218.4 KB** | `IMG hero-craft.jpg` |
| `/artisans` | `1440×900` (Desktop) | 128 | 180 | 0.0007 | 2 | none | 23.3 KB | 218.4 KB | `H1` |
| `/heritage` | `1440×900` (Desktop) | 136 | 204 | 0.0107 | 3 | none | 23.3 KB | 218.4 KB | `P` |
| `/register/artisan` | `1440×900` (Desktop) | 256 | 256 | 0.0001 | 8 | none | 23.3 KB | 218.4 KB | `P` |

*(Note: Local loopback lab timings exclude real-world WAN latency, TLS handshake, CDN edge distance, and mobile CPU throttling; they accurately capture relative transfer bytes, LCP element discovery, preload contention, CLS, and main-thread long tasks.)*

---

## 2. Largest Bottlenecks Identified

### A. Critical — Wasted & Competing Homepage Image Downloads (333 KB wasted on `/`)
- Initial desktop `/` load downloaded **370.6 KB** of images, even though the hero LCP image (`hero-craft.jpg`) is only **38.7 KB**:
  - `goldsmith/stage-01.jpg` (52.4 KB) was marked **`priority={idx === 0}`** below the fold, forcing a `<link rel="preload">` that competes directly with the real hero LCP image.
  - `goldsmith/stage-05.jpg` (90.0 KB), `stage-02.jpg` (71.4 KB), `stage-03.jpg` (57.3 KB), and `stage-04.jpg` (38.9 KB) were all mounted hidden at `opacity-0` and eagerly fetched on initial page load!
  - `brand/kaushalasetu-emblem.png` (315 KB raw PNG) lacked a `sizes` attribute inside `BrandLogo`, so Next.js served **`w=640` (23.6 KB)** on every single route for a **44×44px** icon.
- `next.config.ts` did not configure `images.formats: ["image/avif", "image/webp"]`.
- Raw `public/` assets total **~14.7 MB**, including duplicate `KaushalaSetu_ Heritage Meets Digital Craft.png` (2,005.2 KB backup of `brand/kaushalasetu-logo.png`).

### B. High — Font Preload Weight (218.4 KB on every route)
- `app/layout.tsx` preloaded all 4 Google Font families simultaneously:
  - `Noto_Sans_Kannada` (`bb8ae6d2...woff2`: 88.7 KB)
  - `Cormorant_Garamond` (39.8 KB)
  - `Plus_Jakarta_Sans` (37.2 KB + 27.2 KB)
  - `JetBrains_Mono` (26.9 KB — used only for subtle code/stage badges)
- Removing preload on secondary `JetBrains_Mono` and setting explicit `display: "swap"` on all fonts reduces critical render-path font contention while keeping identical typography.

### C. High — Homepage Main-Thread Long Task (`100ms` desktop / `54ms` mobile) & Client Bundle
- Largest client JS chunks (decoded / transfer):
  - `3zar6-hu774hc.js`: 224.0 KB / 70.8 KB
  - `1gneohlj_vvc9.js`: 178.5 KB / 52.4 KB
  - `0t-54n32itq63.js`: 149.9 KB / 41.9 KB
  - `0etvetmsqcyew.js`: 112.0 KB / 33.4 KB
  - Total homepage script transfer: **267.3 KB**
- `app/page.tsx` statically imported both journey carousels (`JewelleryJourney`, `WoodcraftJourney`), `WoodcraftServices`, `CraftDiscovery`, and `ImageLightbox`, causing `/` to be the only route with main-thread long tasks (`100ms` desktop, `54ms` mobile).

### D. Medium — Public API Caching & Layout Stability
- CLS is already excellent locally (`0.0001` desktop `/`, `0.0000` mobile `/`, `0.0107` `/heritage`).
- `public` GET endpoints (`/api/artisans`, `/api/heritage` when unauthenticated) will be inspected for safe public CDN caching headers without ever caching authenticated or private responses.
