# 05 — Complete Feature Inventory

Status legend: `IMPLEMENTED AND VERIFIED` | `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` | `PARTIALLY IMPLEMENTED` | `FRONTEND ONLY / MOCK DATA` | `BACKEND ONLY` | `SIMULATED / PLACEHOLDER` | `NOT IMPLEMENTED` | `BROKEN / ERROR DETECTED` | `NOT VERIFIED / EXTERNAL ACCESS REQUIRED`

---

## A. Public Discovery & Craft Storytelling Features

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Kannada-First Trilingual Switcher (`kn`, `en`, `tcy`)** | Cultural accessibility in native Kannada/Tulu + English | `lib/i18n/`, `components/providers/language-provider.tsx`, `components/layout/language-selector.tsx` | **IMPLEMENTED AND VERIFIED** | `kn` (`522` lines) & `en` (`522` lines) dictionaries; `tcy` overrides 27 core keys + falls back to `kn`. Cookie + localStorage sync. |
| **Viewport-Matched Editorial Hero** | Present KaushalaSetu mission & search cleanly above fold on first paint | `app/page.tsx#L95-L174`, `app/globals.css#L4` | **IMPLEMENTED AND VERIFIED** | Uses `min-h-[calc(100svh-var(--header-height))]` (`4.25rem`), search bar pushing `/artisans?q=...`, dual CTAs, `hero-craft.jpg`. |
| **Goldsmith Journey (5 Stages)** | Explain traditional goldsmithing from raw bullion to finished jewel | `components/home/jewellery-journey.tsx`, `public/journey/goldsmith/stage-01..05.jpg` | **IMPLEMENTED AND VERIFIED** | Sticky scroll-driven progression (`lg:min-h-[320vh]`), clickable stage tabs, reduced-motion guard, lightbox zoom. Uses generated photographs (static media, not Three.js). |
| **Woodcraft Journey (5 Stages + Drawing/Frame Toggle)** | Showcase timber selection through carving & installation | `components/home/woodcraft-journey.tsx`, `public/journey/woodcraft/*` | **IMPLEMENTED AND VERIFIED** | Stage 02 interactive toggle between `stage-02-drawing.jpg` and `stage-02-frame.jpg`. Stage buttons & lightbox. |
| **Dedicated Woodcraft Services Showcase** | Separate 5 woodworking services with details & direct enquiry links | `components/home/woodcraft-services.tsx` | **IMPLEMENTED AND VERIFIED** (live API `500` on Vercel degrades artisan chips) | Expands inline details & links live carpentry artisans (`GET /api/artisans?category=carpentry`). |
| **Craft Discovery Grid (6 Disciplines)** | Non-uniform editorial directory entry across crafts | `components/home/craft-discovery.tsx` | **IMPLEMENTED AND VERIFIED** | Links each card to `/artisans?category=...` (note `silversmithing` adds `?category=goldsmith&q=silver`). |
| **Featured Artisans & Heritage Preview** | Surface approved artisans & heritage designs on `/` | `app/page.tsx#L49-L67,L187-L378` | **PARTIALLY IMPLEMENTED** | Works locally against MongoDB (`200`); currently empty/hidden on live Vercel because `/api/artisans` & `/api/heritage` return `500`. |
| **Searchable Artisan Directory & Filters** | Discover artisans by keyword, category, district, service | `app/artisans/page.tsx`, `app/api/artisans/route.ts` | **IMPLEMENTED AND VERIFIED** locally; **BROKEN** on live Vercel | Local `GET /api/artisans` verified `200` returning MongoDB artisans; Vercel returns `500`. |
| **Artisan Profile Page + Lightbox + Bookmark** | Show bio, skills, services, portfolio lightbox, products, heritage, bookmark | `app/artisans/[id]/page.tsx`, `app/api/artisans/[id]/route.ts`, `app/api/artisans/[id]/save/route.ts` | **IMPLEMENTED AND VERIFIED** locally (bookmark action unexecuted here) | Rejects invalid IDs with `400` locally; Vercel returns `500`. |

---

## B. Authentication, Registration & RBAC Features

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Firebase Google Popup + Email/Password + Reset** | Unified authentication across roles | `components/providers/auth-provider.tsx`, `app/login/page.tsx` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Client calls Firebase SDK + syncs `/api/auth/session`. Interactive sign-in not executed during discovery audit. |
| **Hydration-Safe Auth Navigation** | Prevent server/client `href` hydration mismatches | `components/providers/auth-provider.tsx#L43,L83`, `components/layout/navbar.tsx#L66-L103`, `app/page.tsx#L78-L90` | **IMPLEMENTED AND VERIFIED** (via code inspection + local SSR HTML) | Uses 3-state `AuthStatus` (`loading` / `authenticated` / `unauthenticated`) initialized identically on server and client. |
| **Registration Choice Hub & Dual Flows** | Distinct Customer/Retailer vs Artisan onboarding paths | `app/register/page.tsx`, `app/register/customer/page.tsx`, `app/register/artisan/page.tsx` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Separate pages + APIs (`/api/auth/register/customer`, `POST /api/artisans`). Unauthenticated artisan registrants cannot upload photos until post-login dashboard. |
| **Server-Side Token Verification & Role Enforcement** | Never trust frontend user IDs or roles | `lib/auth/server.ts`, `app/api/auth/session/route.ts` | **IMPLEMENTED AND VERIFIED** locally; **BROKEN** on live Vercel | Local `GET /api/admin/stats`, `/api/enquiries`, `/api/orders`, `/api/upload` verified returning HTTP `401` without Bearer token. Live Vercel returns HTTP `500`. |
| **Pending Artisan Approval Restrictions** | Restrict pending/rejected artisans from confirmed orders & public listing | `app/api/artisans/route.ts#L80-L83,L252`, `app/api/orders/route.ts#L89-L95`, `app/api/heritage/route.ts#L152-L153`, `app/dashboard/artisan/page.tsx#L396-L413,L925-L979` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Pending artisans excluded from public directory, blocked from `POST /api/orders` (`403`), forced private on heritage creation. |

---

## C. Artisan Empowerment, Voice & Catalogue Features

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Artisan Profile & Portfolio Management** | Manage bio, skills, categories, availability, visibility, Cloudinary photos | `app/dashboard/artisan/page.tsx#L191-L237,L440-L692` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Saves via `POST /api/artisans`. Missing client role check for `customer` role. |
| **Product Catalogue CRUD** | Artisans publish & archive craft products | `app/dashboard/artisan/page.tsx#L318-L358,L695-L829`, `app/api/products/**` | **IMPLEMENTED AND VERIFIED** (read verified against live MongoDB: 1 product returned locally; CRUD writes unexecuted) | Supports multiple images, material notes, price notes, soft delete (`isActive: false`). |
| **Structured Services Collection (`services`)** | Normalized service documents per artisan | `lib/db/collections.ts#L96-L108,L228,L259` | **BACKEND ONLY** | Collection & index exist (`0` docs); no API routes or UI query or write to `services`. |
| **Kannada Voice Quick-Note & Smart Voice Assistant** | Hands-free voice dictation + structured field extraction (`kn-IN` / `en-IN`) without AI keys | `components/voice/kannada-voice-input.tsx`, `components/voice/smart-voice-assistant.tsx`, `lib/voice/craft-extractor.ts` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Uses browser `SpeechRecognition` + regex rules (`KNOWN_ITEMS`, `MATERIAL_PATTERNS`, Kannada/Latin digits for years). Falls back cleanly to manual textarea typing. |

---

## D. Digital Heritage Vault Features

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Public Vault Search & Category Filter** | Browse approved, redacted, non-archived heritage records | `app/heritage/page.tsx`, `app/api/heritage/route.ts#L61-L84` | **IMPLEMENTED AND VERIFIED** locally; **BROKEN** on live Vercel | Local `GET /api/heritage` returns approved sample records (`KS-HER-002`). |
| **Heritage Creation & Privacy Guardrails** | Upload sketches/notes with mandatory privacy defaults | `app/heritage/page.tsx#L107-L158`, `app/api/heritage/route.ts#L113-L204` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Forces `visibility: "private"` whenever `containsSensitiveInfo === true` or artisan is unapproved. |
| **Redaction & Admin Approval Workflow** | Admin reviews, marks redacted/safe, approves public visibility, archives | `app/heritage/[id]/page.tsx#L254-L286`, `app/api/heritage/[id]/route.ts#L87-L176` | **PARTIALLY IMPLEMENTED** | Backend PATCH enforces redaction-before-public & admin-only approval, **but Artisans/Coordinators have NO UI list of their own private/draft records** (`scope=manage` only used for Coordinator count). |

---

## E. Customer Enquiries, Orders, Reviews & Notifications

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Customer Enquiry Submission** | Public/logged-in customers contact artisans | `app/enquiries/new/page.tsx`, `app/api/enquiries/route.ts#L58-L162` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Validated HTTP `400` locally on empty JSON. Rate-limited (`10/min/IP` in-memory). Reference image upload hidden if guest. |
| **Enquiry Triage & Internal Notes** | Artisans & coordinators track status & add internal notes | `app/dashboard/artisan/page.tsx`, `app/dashboard/coordinator/page.tsx`, `app/api/enquiries/[id]/route.ts` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Statuses: `new` -> `viewed` -> `contacted` -> `discussion` -> `confirmed` -> `completed` / `cancelled`. |
| **Order Management & Customer Visibility** | Artisans create/update orders; customers track status | `app/api/orders/**`, `app/dashboard/artisan/page.tsx#L270-L316`, `app/dashboard/customer/page.tsx#L171-L219` | **PARTIALLY IMPLEMENTED (CRITICAL GAP)** | Artisan form never sends `enquiryId` or `customerId` (`app/dashboard/artisan/page.tsx#L281-L290`), yet Customer Dashboard relies on `GET /api/orders` filtering by `customerId` (`app/api/orders/route.ts#L15`). |
| **Customer Reviews & Ratings** | Verified reviews linked to artisans/orders | `lib/db/collections.ts#L181-L191,L232,L261` | **BACKEND ONLY** | Collection schema & index exist (`0` docs); no API routes or UI exist. |
| **In-App Notifications** | Notify users of new enquiries / status changes | `lib/db/collections.ts#L209-L220`, `app/api/enquiries/route.ts#L132-L146` | **BACKEND ONLY (PARTIAL WRITE)** | `POST /api/enquiries` writes `NotificationDoc` best-effort (`0` docs in DB); no `GET/PATCH /api/notifications` route or UI bell exists. |

---

## F. Media Uploads, Admin Governance & Platform Ops

| Feature | Business Purpose | Code Location | Status | Evidence & Notes |
|---|---|---|---|---|
| **Server-Side Cloudinary Multipart Upload** | Keep API secret off client; validate magic bytes; store folder-isolated | `app/api/upload/route.ts`, `components/upload/cloudinary-image-upload.tsx` | **PARTIALLY VERIFIED** | Unauth `POST /api/upload` returns `401` locally; `cloudinary.api.ping()` = `ok`. E2E file upload unverified in this audit. |
| **Admin Governance Dashboard** | Search users/artisans, assign roles, approve/reject artisans, assign coordinators, seed/clear samples | `app/dashboard/admin/page.tsx`, `app/api/admin/**` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** | Clean server RBAC (`["admin"]`). Coordinator dropdown only pulls from current `users` slice (max `50`). |
| **PWA Installability & Offline Page** | Installable mobile web app + offline notice | `app/manifest.ts`, `public/sw.js`, `components/pwa/*`, `app/offline/page.tsx` | **IMPLEMENTED AND VERIFIED** (routes & assets `200`; install prompt runtime not triggered) | Pre-caches `/offline`, icons, emblem; network-first navigation; avoids caching `/api/*` and `/_next/`. |
| **Official Brand Logo Integration** | Consistent official branding across hero, nav, login, dashboards, PWA, OG | `components/brand/brand-logo.tsx`, `public/brand/*`, `app/layout.tsx#L54-L68` | **IMPLEMENTED AND VERIFIED** | Full, compact, and emblem variants; preserves `1536x1024` ratio with `object-contain`. Large uncompressed PNGs (`2 MB` full logo duplicated twice). |
