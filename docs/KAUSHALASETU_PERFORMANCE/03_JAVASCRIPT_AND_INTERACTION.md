# 03 — JavaScript & Interaction Optimization

## Identified Problems
- `ImageLightbox` was statically imported inside both `JewelleryJourney` and `WoodcraftJourney`, even though it is only opened on user click.
- Experimental `next/dynamic` splitting of `WoodcraftJourney`, `WoodcraftServices`, and `CraftDiscovery` was tested and **reverted** because wrapping locale-dependent SSR homepage sections in `next/dynamic`'s internal `<Suspense>` boundary introduced React `#418` text hydration mismatches when `LanguageProvider` restored `"en"` / `"tcy"` from `localStorage` before lazy chunks hydrated (caught immediately by `tests/e2e/hydration.spec.ts`).

## Changes Implemented
- **`components/home/jewellery-journey.tsx` & `components/home/woodcraft-journey.tsx`:**
  - Dynamically imported `ImageLightbox` (`next/dynamic`, `ssr: false`) and mounted it conditionally only when `lightboxOpen === true`.
  - Kept `JewelleryJourney`, `WoodcraftJourney`, `WoodcraftServices`, and `CraftDiscovery` statically imported in `app/page.tsx` for zero-drift SSR/hydration consistency across Kannada, English, and Tulu.

## Measurements & Tradeoffs
- All click-only lightbox code is now excluded from the initial homepage JS execution path.
- Local loopback long tasks vary with concurrent Node/Chrome CPU scheduling; real INP must be confirmed in Vercel Speed Insights after deployment.
