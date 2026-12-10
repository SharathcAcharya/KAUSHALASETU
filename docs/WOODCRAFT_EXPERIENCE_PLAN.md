# KaushalaSetu — Woodcraft 3D Experience & Homepage Architecture Plan

**Date:** 2026-12-09  
**Stack:** Next.js 16.5.0 (App Router, Turbopack, Cache Components), React 19.3.1, TypeScript, Tailwind CSS v4, Three.js (`three` + `@types/three`).

---

## 1. Inspection Summary
- **Homepage (`app/page.tsx`)**: Currently renders Editorial Hero → `JewelleryJourney` → "Crafted by Human Hands" → Craft Discovery → Heritage Vault → Artisan CTA.
- **Jewellery Journey (`components/home/jewellery-journey.tsx`)**: Currently uses 2D layered SVG illustrations with sticky scroll-progress (`lg:min-h-[320vh]`), clickable stage tabs, Prev/Next buttons, and mobile/reduced-motion natural scroll fallback.
- **Backend & PWA**: MongoDB Atlas (`kaushalasetu`), Firebase Google Auth + Admin SDK, Cloudinary signed uploads, `app/manifest.ts`, `public/sw.js`, `/offline`, `InstallPrompt`, and `OnlineStatus` are all verified and working.
- **3D Dependency Choice**: Using **`three` + `@types/three`** directly inside `next/dynamic(..., { ssr: false })` + `IntersectionObserver`-gated client components avoids React 19 peer-dependency conflicts with `@react-three/fiber` v8, keeps the bundle lean, and provides genuine WebGL PBR materials (`MeshStandardMaterial` / `MeshPhysicalMaterial` with procedural `CanvasTexture` wood grain, bump/roughness maps, directional/spot lighting, shadows, and interactive `OrbitControls`).

---

## 2. Reusable Components & Architecture
- **`lib/three/procedural-textures.ts`**: Procedural high-resolution `CanvasTexture` generators for:
  - Teak / Jackfruit natural wood grain, knots, and growth rings (albedo + bump/roughness maps).
  - Brushed / hammered 24k gold and molten crucible emissive textures (albedo + roughness/bump maps).
- **`components/home/woodcraft-canvas.tsx`** (lazy-loaded via `next/dynamic({ ssr: false })`):
  - Real-time Three.js WebGL scene with `OrbitControls` (drag to rotate, zoom in Stage 1 & Stage 4, mobile-friendly pixel ratio cap `Math.min(window.devicePixelRatio, 1.75)`), smooth camera & mesh transitions across all 5 Woodcraft stages:
    1. **Stage 01 — The Beauty of Natural Timber**: 3D cylindrical seasoned timber log with end-grain rings, bark/heartwood contrast, knots, and warm studio key light.
    2. **Stage 02 — Design & Planning**: Blueprint wireframe / architectural elevation lines transitioning into a 3D traditional Coastal Karnataka door frame & lintel structure (paired with a toggleable Drawing vs. 3D Structure comparison).
    3. **Stage 03 — Cutting, Shaping & Construction**: 3D interlocking door stiles, rails, mortise-and-tenon panels, and window frame assembly.
    4. **Stage 04 — Traditional Artistic Wood Carving**: 3D wooden panel with physically extruded lotus, temple arch, and geometric relief carvings that animate out of the plain wood surface, with interactive close-up zoom & rotation.
    5. **Stage 05 — Finishing & Timeless Creation**: Satin-oiled/polished carved traditional wooden door set within a warm architectural entrance surround with cinematic camera sweep.
- **`components/home/woodcraft-journey.tsx`**:
  - Sticky scroll-responsive 5-stage container (`ಮರದಿಂದ ಅದ್ಭುತ ಕಲಾಕೃತಿಯವರೆಗೆ` / `The Art of Woodcraft — From Timber to Timeless Masterpiece`), clickable stage rail, Previous/Next buttons, Drawing-vs-Structure comparison toggle in Stage 2, and mobile/reduced-motion natural scroll fallback.
- **`components/home/woodcraft-services.tsx`**:
  - Dedicated 5-service showcase (Customised wooden house-door designs, Complete house door & window work, Artistic wood design, Traditional & detailed wood carving, Custom wooden craftsmanship & installation) with unique visuals, View Details drawer/inline expansion, Enquire Now CTA (`/enquiries/new?service=...`), and live MongoDB carpentry artisan links.
- **`components/home/goldsmith-canvas.tsx`** (lazy-loaded via `next/dynamic({ ssr: false })`):
  - Upgrades `JewelleryJourney` (`components/home/jewellery-journey.tsx`) to real Three.js PBR metallic & molten visuals across all 5 stages (Raw gold nugget cluster → Crucible with glowing molten gold → Traditional ingot mould & bar → Filigree & ruby-set medallion relief → Finished antique gold Karavali necklace on a dark velvet plinth).
- **`components/home/craft-discovery.tsx`**:
  - Art-directed asymmetrical Craft Discovery section covering Goldsmiths, Silversmiths, Woodcraft & Carpentry, Blacksmithing, Stone Carving & Sculpture, and Other Traditional Crafts, linked to `/artisans?category=...` using real MongoDB category data.

---

## 3. Reorganised Homepage Narrative (`app/page.tsx`)
1. **Cinematic Hero** introducing KaushalaSetu + official logo + search.
2. **Goldsmith Jewellery Journey** (upgraded with real 3D PBR metal & lighting).
3. **Woodcraft Journey** ("ಮರದಿಂದ ಅದ್ಭುತ ಕಲಾಕೃತಿಯವರೆಗೆ" — 5-stage 3D timber-to-door experience) + **Woodcraft Services**.
4. **Explore Traditional Crafts** (6 distinct craft disciplines).
5. **Featured Real Artisan Stories** ("Crafted by Human Hands" from MongoDB).
6. **Digital Heritage Vault** (approved public records only).
7. **Customer & Artisan Connection + Final Registration & Enquiry CTA**.
