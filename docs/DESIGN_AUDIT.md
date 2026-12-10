# KaushalaSetu — Complete Design & UX Audit

**Audit Date:** 2026-12-09  
**Scope:** Homepage, Navigation, Footer, Artisan Directory, Artisan Profiles, Craft Categories, Digital Heritage Vault, Login, Customer/Artisan/Coordinator/Admin Dashboards, Enquiry Forms, Language Selector, Mobile Responsiveness.

---

## 1. Why the Current UI Looks Generic

1. **Repetitive Card Grids Everywhere**:
   - The homepage uses identical 3-column / 4-column rounded white cards (`rounded-xl border`) for Craft Categories, Featured Artisans, Heritage Vault, and How It Works. Everything has the same visual weight, making the page feel like a standard SaaS/AI template rather than a heritage craftsmanship institution.
2. **Weak Typography Hierarchy**:
   - Headings and body both use `Noto_Sans_Kannada` + `Plus_Jakarta_Sans` with uniform weights. There is no editorial serif display voice for English/Latin headings or strong scale contrast between display titles, section kickers, and body copy.
3. **Flat Image & Craft Presentation**:
   - The homepage lacks a signature interactive experience showing *how* traditional Coastal Karnataka goldsmiths transform raw gold into timeless jewellery.
   - Artisan portfolios and Heritage Vault detail pages render static `<img>` tags without a lightbox or zoom inspection experience.
4. **Generic Hero & Section Rhythm**:
   - The Hero is a standard left-aligned text block + boxed logo card on a dotted pattern (`radial-gradient`), followed by predictable uniform sections without asymmetrical editorial pacing or museum-grade archival framing.
5. **Color Token Drift**:
   - Current tokens (`#faf7f2`, `#1c2536`, `#9e4f28`, `#b88428`) lean toward generic navy-orange SaaS rather than the refined KaushalaSetu heritage palette (`#F5F1E8` warm ivory, `#1F211F` deep charcoal, `#A98445` antique gold, `#A65E45` muted terracotta, `#FCFAF5` warm white, `#77746D` secondary grey).
6. **PWA & Mobile App Polish Missing**:
   - `app/manifest.ts` exists minimally, but lacks 192×192, 512×512, and maskable 512×512 icons in `public/icons/`, a service worker (`/sw.js`), an offline fallback (`/offline`), an install prompt (`InstallPrompt`), and online/offline status feedback (`OnlineStatus`).

---

## 2. Page-by-Page Audit Summary

| Surface | Current Issue | Planned Agency Redesign |
|---|---|---|
| **Global Design System** | Generic rounded-xl cards & uniform sans-serif | `#F5F1E8` ivory, `#1F211F` charcoal, `#A98445` antique gold, `#A65E45` terracotta, `#FCFAF5` warm white; `Cormorant_Garamond` editorial serif + `Noto_Sans_Kannada` + `Plus_Jakarta_Sans`; fine `1px` hairline borders. |
| **Navbar & Footer** | Standard header bar; footer lacks editorial structure | Clean hairline header with compact official emblem, refined nav links, accessible mobile drawer, and structured editorial footer with PWA install trigger. |
| **Homepage** | Predictable 4-section card stack | Editorial Hero -> **5-Stage Interactive Jewellery Journey** ("From Raw Gold to Timeless Craft") -> **"Crafted by Human Hands"** asymmetric storytelling -> **Editorial Craft Discovery** -> **Curated Heritage Vault** -> Subtle Artisan CTA. |
| **Artisan Profiles & Heritage** | No image zoom or lightbox | Interactive **Image Lightbox & Zoom** modal with keyboard navigation (`Esc`, `←`, `→`). |
| **Dashboards** | Functional but visually heavy | Refined `#FCFAF5` surfaces, hairline dividers, high-legibility Kannada labels, large touch targets for senior artisans, zero functional regressions. |
| **PWA** | Minimal manifest only | Full installable PWA with `public/icons/` (192, 512, maskable), `/sw.js` (strictly excluding `/api/**` and private routes), `/offline`, `InstallPrompt`, `OnlineStatus`. |
