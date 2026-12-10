# KaushalaSetu — Visual Quality Overhaul Report

**Date:** 2026-12-09  
**Project:** KaushalaSetu (`D:\Projects\KAUSHALASETU`)

---

## 1. Summary of Visual Overhaul
- **Eliminated Cartoonish Procedural 3D**: Removed the low-poly Three.js primitive scenes (`DodecahedronGeometry`, `TorusGeometry`, `BoxGeometry` + procedural striped `CanvasTexture`s) and fixed the `THREE.WebGLShadowMap: PCFSoftShadowMap has been removed` console warning completely.
- **Rebuilt Both Journeys as Luxury Craft Exhibitions**:
  - **Goldsmith Journey** (`components/home/jewellery-journey.tsx`): 5 stages using dark-lit macro studio editorial imagery (`/journey/goldsmith/stage-01..05.jpg`), smooth crossfades, subtle Ken Burns motion (disabled under `prefers-reduced-motion`), sticky desktop scroll-progress, natural mobile vertical flow, and fullscreen `ImageLightbox` inspection.
  - **Woodcraft Journey** (`components/home/woodcraft-journey.tsx`): 5 stages using rich teak/workshop imagery (`/journey/woodcraft/stage-01..05.jpg`), an interactive **Artisan Drawing vs. Planned Door Frame** toggle in Stage 02, and fullscreen macro zoom inspection.
- **Art-Directed Hero & Woodcraft Services**:
  - **Hero** (`app/page.tsx`): Anchored with `/journey/hero-craft.jpg` and the compact official KaushalaSetu emblem alongside Kannada-first editorial typography.
  - **Woodcraft Services** (`components/home/woodcraft-services.tsx`): Upgraded all 5 service rows with crisp photographic thumbnails, expandable details, connected MongoDB carpentry artisans, and validated `/enquiries/new?service=...` prefill.

## 2. Asset Transparency Breakdown
1. **Real Photographs / Videos**: None bundled in `public/journey/` yet; real artisan & heritage photos are uploaded dynamically to Cloudinary by authenticated users.
2. **Generated Editorial Images**: All 12 images in `public/journey/` (`hero-craft.jpg`, `goldsmith/stage-01..05.jpg`, `woodcraft/stage-01..05.jpg`, `stage-02-drawing.jpg`, `stage-02-frame.jpg`).
3. **Actual Interactive 3D Models**: None active (removed cartoonish low-poly WebGL primitives; optional `.glb` support can be added later when real high-detail photogrammetry models are available).
4. **Procedural Illustrative Geometry**: None remaining in the journeys.
5. **Items Requiring Real Workshop Assets**: Replacing the 12 generated editorial images in `public/journey/` with consenting Coastal Karnataka workshop photography.
