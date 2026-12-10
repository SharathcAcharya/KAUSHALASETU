# KaushalaSetu — Cinematic Redesign & Editorial Architecture Report

**Date:** 2026-12-09  
**Project:** KaushalaSetu (`D:\Projects\KAUSHALASETU`)

---

## 1. Visual Identity & Design System
- **Palette**: Warm Ivory (`#F5F1E8`), Deep Charcoal (`#1F211F`), Antique Gold (`#A98445`), Muted Terracotta (`#A65E45`), Warm White (`#FCFAF5`), Secondary Grey (`#77746D`), and Hairline Border (`#DCD4C4`).
- **Typography**: `Cormorant_Garamond` for editorial display headings + `Noto_Sans_Kannada` (primary) + `Plus_Jakarta_Sans` + `JetBrains_Mono`.
- **Official Branding**: Preserved `public/KaushalaSetu_ Heritage Meets Digital Craft.png` and integrated `BrandLogo` (`full`, `compact`, `emblem`) across Navbar, Footer, Hero, Login, Dashboards, Favicon, Manifest, and OG metadata.

## 2. Signature Feature: "From Raw Gold to Timeless Craft" (`ಕಚ್ಚಾ ಚಿನ್ನದಿಂದ ಕಲಾತ್ಮಕ ಆಭರಣದವರೆಗೆ`)
- Implemented in `components/home/jewellery-journey.tsx` with 5 stages:
  1. **Stage 01 — Raw Material** ("The Beginning" / "ಆರಂಭ")
  2. **Stage 02 — Melting** ("Transformation" / "ರೂಪಾಂತರ") with controlled crucible glow
  3. **Stage 03 — Shaping** ("Taking Shape" / "ರೂಪ ಪಡೆಯುವಿಕೆ")
  4. **Stage 04 — Craftsmanship** ("The Art of Craftsmanship" / "ಕಲಾವಂತಿಕೆಯ ಸ್ಪರ್ಶ")
  5. **Stage 05 — Final Creation** ("Made to Be Treasured" / "ಸಂರಕ್ಷಿಸಲು ಯೋಗ್ಯವಾದ ಸೃಷ್ಟಿ") with CTAs to `/artisans` and `/heritage`
- **Interaction Engine**: Sticky scroll-pinned stage on `lg:` desktop with 100% reversible backward scrolling, clickable 5-stage navigation rail, Previous/Next controls, progress indicator, and a non-pinned naturally scrolling layout for mobile and `prefers-reduced-motion`.
- **Upgrading Visuals with Original Photography**: Currently uses curated SVG visual compositions clearly labelled as ready for original photography. To upgrade, add authentic workshop photographs at `public/journey/stage-01.jpg` through `stage-05.jpg` and swap them into `StageArtwork` in `components/home/jewellery-journey.tsx`.

## 3. Editorial Homepage & Interactive Refinements
- **"Crafted by Human Hands"**: Asymmetric spotlight + artisan roster backed by real MongoDB records.
- **Editorial Craft Discovery**: Clean hairline-bordered index (`01`–`05`) backed by MongoDB `craftCategories`.
- **Digital Heritage Vault Showcase**: Archival paper aesthetic (`#F5F1E8`) displaying only approved public records.
- **Image Lightbox & Zoom**: Added `components/ui/image-lightbox.tsx` with keyboard navigation (`Esc`, `←`, `→`) and zoom toggle on Artisan Profiles and Heritage Detail pages.
