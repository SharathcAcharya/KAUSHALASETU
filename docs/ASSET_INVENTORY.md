# KaushalaSetu — Visual Asset Inventory

**Updated:** 2026-12-09

This inventory distinguishes strictly between **official brand assets**, **generated studio/editorial images**, and **user-uploaded real artisan records** in MongoDB/Cloudinary.

| Asset Path | Section / Stage | Aspect Ratio | Type & Source Status |
|---|---|---|---|
| `public/KaushalaSetu_ Heritage Meets Digital Craft.png` | Original official brand backup | 3:2 (1536×1024) | **Official Brand Asset** (user-provided) |
| `public/brand/kaushalasetu-logo.png` | Full logo / OG image | 3:2 (1536×1024) | **Official Brand Asset** |
| `public/brand/kaushalasetu-emblem.png` | Compact Navbar, Footer, Dashboards | 1:1 (512×512) | **Official Brand Derivative** |
| `public/icons/icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png` | PWA Manifest & Install Icons | 1:1 | **Official Brand Derivative** |
| `public/journey/hero-craft.jpg` | Homepage Hero | 4:3 | **Generated Editorial Image** (replace with real artisan bench photo when available) |
| `public/journey/goldsmith/stage-01.jpg` | Goldsmith Stage 01 — Raw Material | 4:3 | **Generated Editorial Image** |
| `public/journey/goldsmith/stage-02.jpg` | Goldsmith Stage 02 — Melting | 4:3 | **Generated Editorial Image** |
| `public/journey/goldsmith/stage-03.jpg` | Goldsmith Stage 03 — Shaping | 4:3 | **Generated Editorial Image** |
| `public/journey/goldsmith/stage-04.jpg` | Goldsmith Stage 04 — Craftsmanship | 4:3 | **Generated Editorial Image** |
| `public/journey/goldsmith/stage-05.jpg` | Goldsmith Stage 05 — Final Creation | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-01.jpg` | Woodcraft Stage 01 — Natural Timber | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-02-drawing.jpg` | Woodcraft Stage 02 — Artisan Drawing | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-02-frame.jpg` | Woodcraft Stage 02 — Planned Door Frame | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-03.jpg` | Woodcraft Stage 03 — Joinery | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-04.jpg` | Woodcraft Stage 04 — Wood Carving | 4:3 | **Generated Editorial Image** |
| `public/journey/woodcraft/stage-05.jpg` | Woodcraft Stage 05 — Finished Doorway | 4:3 | **Generated Editorial Image** |
| Cloudinary URLs (`kaushalasetu/*`) | Artisan profiles, portfolios, Heritage Vault | Variable | **Real User-Uploaded Photographs** (when uploaded by authenticated artisans/coordinators) |

## Assets Still Recommended from Real Artisan Workshops
To replace the 12 generated editorial images with authentic regional documentation, capture 4:3 (minimum 1600×1200) photographs from consenting Coastal Karnataka workshops and overwrite the corresponding `.jpg` paths in `public/journey/`.
