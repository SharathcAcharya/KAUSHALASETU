# KaushalaSetu — Complete Visual Quality Audit

**Audit Date:** 2026-12-09  
**Project:** KaushalaSetu (`D:\Projects\KAUSHALASETU`)  
**Three.js Version Inspected:** `0.187.0`

---

## 1. Root Causes of Cartoonish / Procedural Appearance

1. **Goldsmith Journey (`components/home/goldsmith-canvas.tsx`)**:
   - **Geometry**: Uses `DodecahedronGeometry` for gold nuggets, `CylinderGeometry` for a crucible, `BoxGeometry` for an ingot, `TorusGeometry` for rings, and `TubeGeometry` + `SphereGeometry` for a necklace. These primitive shapes read as toy-like 3D diagrams rather than real 24k goldsmithing.
   - **Materials & Lighting**: Relies on a flat procedural `CanvasTexture` bump map (`createGoldBumpTexture`) with no environment map (`envMap` / IBL), causing metallic surfaces to lack realistic specular reflections and micro-surface depth.
   - **Background & Framing**: Uniform `#141514` background without atmospheric workshop depth, real tools, or macro depth of field.

2. **Woodcraft Journey (`components/home/woodcraft-canvas.tsx`)**:
   - **Geometry**: Uses `CylinderGeometry` for a log, `BoxGeometry` for door frames, and `ExtrudeGeometry` petals + `OctahedronGeometry` medallions for carving. These look like low-poly CAD blocks rather than seasoned Coastal Karnataka teak/jackfruit wood or hand-chiseled relief carving.
   - **Textures**: `createWoodTextures()` paints horizontal sine-wave stripes on a 512×512 `<canvas>`, which looks visibly synthetic up close.
   - **Console Warning (`THREE.WebGLShadowMap`)**: Line 41 sets `renderer.shadowMap.type = THREE.PCFSoftShadowMap`, which was removed in `three@0.187.0` (falling back to `PCFShadowMap` with a runtime warning).

3. **Hero & Woodcraft Services (`app/page.tsx`, `components/home/woodcraft-services.tsx`)**:
   - **Hero**: Currently shows text + the boxed logo without a compelling real-craft editorial photograph anchoring the visual narrative.
   - **Woodcraft Services**: Uses small `120×80` line-art SVG motifs (`ServiceMotif`) instead of rich photographic or studio-grade craft imagery.

4. **Craft Discovery (`components/home/craft-discovery.tsx`)**:
   - Uses solid `#1F211F` / `#ECE6DA` / `#FCFAF5` boxes with Lucide icons (`Gem`, `Hammer`, `Anvil`, `Landmark`), which feel flat compared to a curated museum/editorial exhibition.

---

## 2. Component-by-Component Correction Plan

| Component | Issue | Planned Correction |
|---|---|---|
| `goldsmith-canvas.tsx` & `jewellery-journey.tsx` | Primitive Three.js shapes & missing IBL | Replace cartoonish primitives with **5 high-resolution, dark-lit macro studio editorial images** (`public/journey/goldsmith/stage-01..05.png`), smooth crossfades, subtle Ken Burns camera drift, depth-of-field framing, and fullscreen lightbox inspection. Clearly document images as generated editorial visuals ready for real workshop photography. |
| `woodcraft-canvas.tsx` & `woodcraft-journey.tsx` | Low-poly CAD blocks, synthetic stripe texture, `PCFSoftShadowMap` warning | Replace low-poly primitives (eliminating `PCFSoftShadowMap` warning and reducing JS bundle) with **5 high-resolution editorial woodcraft images** (`public/journey/woodcraft/stage-01..05.png`), interactive **Stage 2 Drawing vs. Finished Door** comparison, and fullscreen macro zoom inspection. |
| `app/page.tsx` (Hero) | No real-craft visual anchor in Hero | Add a framed, art-directed Hero craft image alongside the Kannada/English editorial headline and official KaushalaSetu logo. |
| `woodcraft-services.tsx` | Line-art SVG thumbnails | Upgrade to refined editorial rows with craft-specific visual framing, clear service details, and validated `/enquiries/new?service=...` prefill. |
| `craft-discovery.tsx` | Flat icon-only boxes | Give each of the 6 craft disciplines distinct tonal framing, archival numbering, and clear category routing. |
| `next.config.ts` & `sw.js` | Ensure generated/local journey assets are optimized and cached safely | Keep private `/api/**` and `/dashboard/**` uncached; allow public `/journey/**` assets to load cleanly with `next/image` optimization. |
