# KaushalaSetu — Woodcraft 3D Experience & Homepage Verification Report

**Date:** 2026-12-09  
**Build & Runtime:** Next.js 16.5.0 (Turbopack, Cache Components), React 19.3.1, TypeScript, Three.js

---

## 1. What Was Implemented
1. **3D Woodcraft Journey ("ಮರದಿಂದ ಅದ್ಭುತ ಕಲಾಕೃತಿಯವರೆಗೆ" / "The Art of Woodcraft — From Timber to Timeless Masterpiece")**:
   - `components/home/woodcraft-journey.tsx` + `components/home/woodcraft-canvas.tsx` (lazy-loaded with `next/dynamic({ ssr: false })` + `IntersectionObserver`).
   - 5 interactive stages with real-time Three.js WebGL PBR meshes, procedural wood-grain albedo/bump/end-grain textures (`lib/three/procedural-textures.ts`), directional shadows, and `OrbitControls` rotation/zoom:
     - Stage 01: 3D Seasoned Timber Log & Planks
     - Stage 02: Design & Planning with interactive **Artisan Drawing vs. 3D Wood Structure** toggle
     - Stage 03: Cutting, Shaping & Joinery (animated mortise-and-tenon assembly)
     - Stage 04: Traditional Artistic Wood Carving (12-petal extruded lotus relief emerging in physical Z-depth with close-up zoom)
     - Stage 05: Finishing & Timeless Creation (satin-clearcoat carved double door in stone surround with brass hardware)
2. **Dedicated Woodcraft Services Section** (`components/home/woodcraft-services.tsx`):
   - All 5 required woodworking services presented individually with bespoke architectural motifs, expandable **View Details** panels, **Enquire Now** links pre-filling `/enquiries/new?service=...`, and connected MongoDB carpentry artisan links.
3. **Upgraded 3D Goldsmith Journey** (`components/home/jewellery-journey.tsx` + `components/home/goldsmith-canvas.tsx`):
   - Upgraded to real-time Three.js PBR metallic & molten visuals across all 5 stages (Raw gold nugget cluster → Glowing molten crucible → Ingot mould & band → Filigree & ruby cabochon medallion → Finished antique gold Karavali necklace on plinth).
4. **Expanded Craft Discovery & Reorganised Homepage** (`components/home/craft-discovery.tsx`, `app/page.tsx`):
   - Covers Goldsmithing, Silversmithing, Woodcraft & Carpentry, Blacksmithing, Stone Carving & Sculpture, and Other Traditional Crafts.
   - Homepage order: Hero → Goldsmith Journey → Woodcraft Journey → Woodcraft Services → Craft Discovery → Crafted by Human Hands (MongoDB) → Digital Heritage Vault (MongoDB) → Connection & CTA.

---

## 2. Real 3D vs. Rendered/Procedural Visuals
- **Real-time Interactive 3D Models (Three.js WebGL)**: Both the 5-stage **Woodcraft Journey** (`WoodcraftCanvas`) and 5-stage **Goldsmith Journey** (`GoldsmithCanvas`) render genuine 3D geometry (`CylinderGeometry`, `BoxGeometry`, `TorusGeometry`, `ExtrudeGeometry`, `TubeGeometry`, `DodecahedronGeometry`) with procedural PBR textures, shadows, and `OrbitControls`.
- **2D Vector Motifs**: The 5 Woodcraft Service items in `WoodcraftServices` use bespoke architectural SVG motifs.
- **No Fake Footage**: No fabricated workshop videos or fake artisan claims are used.

---

## 3. How to Test Every Interaction
1. **Desktop Scroll & Stage Rail**: Scroll through the Goldsmith and Woodcraft journeys on desktop (`>= 1024px`) — stages transition smoothly and reverse when scrolling up. Click any stage tab (`01`–`05`) or Prev/Next buttons.
2. **3D Rotation & Zoom**: Drag inside either 3D canvas to rotate the timber log, carved relief panel, or gold necklace; scroll inside the canvas to zoom in on Stage 04 carving depth.
3. **Stage 02 Drawing vs. 3D Toggle**: On Woodcraft Stage 02, toggle between **Artisan Drawing** and **3D Wood Structure**.
4. **Mobile & Reduced Motion**: Resize to `360px`/`390px` (or enable OS reduced motion) — journeys switch to a non-pinned naturally scrolling layout with touch-friendly Prev/Next controls.
5. **Woodcraft Services → Enquiry**: Expand **View Details** on any service, then click **Enquire Now** to verify `/enquiries/new?service=...` pre-fills the service field.
