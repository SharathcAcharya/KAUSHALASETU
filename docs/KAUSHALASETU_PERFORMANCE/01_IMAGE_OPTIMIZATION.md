# 01 — Image Optimization

## Identified Problems
1. **AVIF Disabled:** `next.config.ts` did not include `images.formats: ["image/avif", "image/webp"]`, serving larger WebP/JPEG payloads.
2. **Oversized Emblem on Every Route:** `components/brand/brand-logo.tsx` rendered `brand/kaushalasetu-emblem.png` (`315.1 KB` raw PNG, `512×512`) inside a `40–44px` container without a `sizes` attribute, causing Next.js to serve `w=640` (`23.6 KB`) on every route.
3. **Below-the-Fold `priority` Contention:** `components/home/jewellery-journey.tsx` set `priority={idx === 0}` on `stage-01.jpg`, forcing a `<link rel="preload">` that competed with the actual hero LCP image (`hero-craft.jpg`).
4. **Eager Hidden Carousel Downloads:** `JewelleryJourney` and `WoodcraftJourney` mounted all 5 stage `<Image>` nodes simultaneously at `opacity-0`, downloading `~309 KB` (desktop) / `~235 KB` (mobile) of hidden images on initial homepage load.
5. **Duplicate Backup Asset:** `public/KaushalaSetu_ Heritage Meets Digital Craft.png` (`2,005.2 KB`) is an identical backup of `public/brand/kaushalasetu-logo.png` (`2,005.2 KB`). Left untouched per policy (backup preserved; not referenced by code).

## Changes Implemented
- **`next.config.ts`:** Added `images: { formats: ["image/avif", "image/webp"] }`.
- **`components/brand/brand-logo.tsx`:** Added accurate `sizes` attributes (`44px` for `emblem`, `(max-width: 640px) 40px, 44px` for `compact`, `(max-width: 640px) 340px, 420px` for `full`).
- **`app/page.tsx`:** Added `fetchPriority="high"` to the hero LCP image (`/journey/hero-craft.jpg`) and removed `priority` from the tiny overlay `<BrandLogo variant="compact" />`.
- **`components/home/jewellery-journey.tsx` & `components/home/woodcraft-journey.tsx`:** Removed `priority={idx === 0}`, switched stage images to `loading="lazy"` + `decoding="async"`, and mounted only the active stage plus adjacent stages (`Math.abs(idx - activeStage) <= 1`) after the section enters the viewport (`IntersectionObserver`, `rootMargin: "0px"`).

## Before vs. After Measurements (Local `next start`)

| Asset / Metric | Baseline | After Optimization | Delta |
|---|---:|---:|---:|
| Desktop `/` Total Image Transfer | `370.6 KB` | **`86.6 KB`** | **`-76.6%`** |
| Mobile `/` Total Image Transfer | `297.6 KB` | **`42.7 KB`** | **`-85.7%`** |
| Hero LCP `hero-craft.jpg` | `38.7 KB` | **`20.7 KB`** | **`-46.5%`** |
| `kaushalasetu-emblem.png` (all routes) | `23.6 KB` (`w=640`) | **`0.9 KB`** (`w=48`) | **`-96.2%`** |
| `goldsmith/stage-01.jpg` (Desktop / Mobile) | `52.4 KB` / `40.0 KB` | `27.8 KB` / `21.1 KB` | `-46.9%` / `-47.3%` |
| `goldsmith/stage-02..05.jpg` (Mobile `/`) | `165.5 KB+` | **`0 KB`** | **`-100%`** |

## Remaining Limitations
- `public/KaushalaSetu_ Heritage Meets Digital Craft.png` (`2 MB`) remains as a preserved backup in `public/` (unreferenced at runtime). Moving it outside `public/` to `docs/` would shrink repo deployment artifact size further without affecting runtime pages.
