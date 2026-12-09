# KaushalaSetu — Project Technical Audit

**Audit Date:** 2026-12-09  
**Project:** KaushalaSetu (`D:\Projects\KAUSHALASETU`)  
**Stack:** Next.js 16.5.0 (App Router, Turbopack, Cache Components), React 19, TypeScript, Tailwind CSS v4, Firebase Auth & Admin SDK, MongoDB Atlas (`kaushalasetu`), Cloudinary.

---

## 1. Executive Summary
The core architecture of KaushalaSetu is cleanly structured and compiles with zero TypeScript/ESLint errors. The Kannada-first i18n system, Firebase token verification, MongoDB schema definitions, Digital Heritage Vault privacy-by-default logic, and Kannada Web Speech API (`kn-IN`) are implemented. However, several **High** and **Medium** priority gaps exist in branding integration, portfolio/notes/order UI completeness, coordinator assignment, customer order visibility, security headers, and live service verification.

---

## 2. Inventory of Existing Implementation

| Area | Status | Notes |
|---|---|---|
| Kannada-first i18n (`kn`, `en`, `tcy`) | Implemented | Typed dictionary parity; `kn` default; Tulu progressive fallback to `kn`. Minor hardcoded English strings in 3 places. |
| Firebase Google Auth + Admin Verification | Implemented | `verifyRequestAuth` verifies ID tokens with `checkRevoked=true`, enforces server-side roles, prevents self-escalation. |
| MongoDB Atlas Schemas & Indexes | Partially Complete | All 9 collections defined in `collections.ts`; indexes exist for 6 collections; `services`, `reviews`, `notifications` lack indexes/endpoints. |
| Public Homepage & Artisan Directory | Implemented | Responsive Kannada-first UI, search, category/district/service filters, sample data fallback when DB empty. |
| Artisan Profile & Dashboard | Partially Complete | Profile & services editor works; **missing** portfolio photo upload UI and enquiry internal-notes UI. |
| Digital Heritage Vault | Implemented | Private-by-default, sensitive-info flag, redaction notes, admin approval gate, Cloudinary upload. |
| Customer Enquiries & Voice Assist | Implemented | Rate-limited `POST /api/enquiries`, `kn-IN` Web Speech API with editable textarea and manual fallback. |
| Order Management | Partially Complete | API supports full order fields; Artisan UI lacks `makingCharges`, `materialDetails`, `deliveryNotes`; Customer Dashboard does not display orders. |
| Coordinator & Admin Dashboards | Partially Complete | Admin stats/role/approval/seed work; **missing** coordinator-to-artisan assignment UI and coordinator enquiry/order actions. |
| Official Logo & Branding | Missing | Official logo exists at `public/KaushalaSetu_ Heritage Meets Digital Craft.png` (`1536×1024`) but is not yet integrated into UI, favicon, manifest, or OG metadata. |

---

## 3. Classified Findings

### Critical Priority
- **C-1: Official KaushalaSetu Logo & Brand Assets Not Integrated**
  - The official logo (`public/KaushalaSetu_ Heritage Meets Digital Craft.png`) is unused. Navbar, Hero, Footer, Login, Dashboards, Favicon, Manifest, and Open Graph metadata currently use generic placeholders (`Sparkles` icon / default `favicon.ico`).
- **C-2: Live External Service Connectivity Not Yet Verified**
  - `.env` contains credentials for MongoDB Atlas, Firebase, and Cloudinary, but live connectivity, collection initialization, Firebase Admin private key parsing, and Cloudinary API-key permissions for server-signed uploads have not yet been runtime-verified.

### High Priority
- **H-1: Missing Security Headers & Cloudinary Image Domain Config**
  - `next.config.ts` lacks HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and `images.remotePatterns` for `res.cloudinary.com`.
- **H-2: Incomplete Artisan Dashboard Workflows**
  - `app/dashboard/artisan/page.tsx` does not expose `portfolioPhotos` upload/removal UI, `internalNotes` UI for enquiries, or `makingCharges` / `materialDetails` / `deliveryNotes` fields for orders.
- **H-3: Customer Dashboard Missing Orders & Artisan Details for Saved Profiles**
  - `app/dashboard/customer/page.tsx` does not fetch/display confirmed orders from `GET /api/orders`, and `savedArtisanIds` renders raw IDs instead of artisan names/locations.
- **H-4: Coordinator Assignment Workflow Missing in Admin Dashboard**
  - `PATCH /api/artisans/[id]` supports `managedByCoordinatorId`, but `app/dashboard/admin/page.tsx` has no UI to assign a coordinator to an artisan.

### Medium Priority
- **M-1: Missing Indexes for `services`, `reviews`, `notifications`**
  - `ensureIndexes()` in `lib/db/collections.ts` should index `services`, `reviews`, and `notifications` so all 9 collections are properly indexed.
- **M-2: Hardcoded English Strings in UI Components**
  - `app/heritage/[id]/page.tsx` (`"Mark Redacted (Safe)"`), `components/upload/cloudinary-image-upload.tsx` (file validation errors), and `app/dashboard/coordinator/page.tsx` (raw `approvalStatus` string) bypass `lib/i18n`.
- **M-3: `services` & `notifications` Operational Sync**
  - Submitting an enquiry or updating an order does not yet record a notification in `notifications`, and artisan `servicesOffered` are not synced/readable if queried via `services`.

### Low Priority
- **L-1: Unused Template SVGs in `public/`**
  - `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` from `create-next-app` remain in `public/`.
- **L-2: `.env` vs `.env.local` Documentation Clarity**
  - Credentials are stored in `.env`; both `.env` and `.env.local` are ignored by `.gitignore` (`.env*`), which is safe, and should be clearly documented.
