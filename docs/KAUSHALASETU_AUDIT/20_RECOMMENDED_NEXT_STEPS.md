# 20 — Prioritized Remediation Roadmap & Recommended Next Steps

*(Audit deliverable only — no code was changed during this discovery phase.)*

## Phase 1 — P0 Blockers (Production Live Recovery)
1. **Diagnose & Fix Live Vercel HTTP `500` Across API Routes:**
   - Open Vercel Project -> **Logs / Runtime Logs** and inspect why `/api/health`, `/api/artisans`, `/api/auth/session` etc. fail with HTTP `500` empty body while `/api/categories` returns `200`.
   - Verify all Vercel Environment Variables (`FIREBASE_ADMIN_*`, `MONGODB_URI`, `CLOUDINARY_*`) are configured cleanly in Vercel Production scope (including `\n` formatting on `FIREBASE_ADMIN_PRIVATE_KEY`), and redeploy commit `82ad922` (note: live `/` HTML lacked `_vercel/insights` / `_vercel/speed-insights`).
   - Verify `kaushalasetu.vercel.app` is listed under **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google OAuth works on production.
   - Add structured `console.error` logging inside API `catch` blocks so future 500 failures surface diagnostics in Vercel logs cleanly without leaking secrets to clients.

## Phase 2 — P1 Core Workflow & Security Fixes
2. **Fix Enquiry-to-Order Customer Linkage (`app/dashboard/artisan/page.tsx`, `app/api/orders/route.ts`):**
   - Add a `"Convert Enquiry to Order"` action directly on each enquiry card in `ArtisanDashboardPage` (and `CoordinatorDashboardPage`) passing `enquiryId` and `customerId` to `POST /api/orders`, so customers see confirmed/in-progress orders in `/dashboard/customer`.
3. **Add Private / Draft Heritage Management Tab (`app/heritage/page.tsx` or `app/dashboard/artisan/page.tsx`):**
   - Expose `GET /api/heritage?scope=manage` so artisans and coordinators can view their own `draft` / `pending_review` / `private` records, upload multiple pages (`.max(12)`), mark sensitive records redacted, edit details, and submit for admin approval.
4. **Enforce Client Role Guard on `/dashboard/artisan` & Remove Misleading Customer CTA:**
   - Redirect/block `customer` users visiting `/dashboard/artisan` directly (directing intentional role switches through `/register/artisan`), and replace the `"Become an Artisan"` button in `CustomerDashboardPage` or route it intentionally.
5. **Tighten Coordinator Scope & Public Artisan Contact Privacy:**
   - Restrict `coordinator` `GET`/`PATCH` access in `app/api/heritage/[id]/route.ts` to records created by the coordinator or owned by artisans in `managedByCoordinatorId`.
   - Redact `contactPreferences.phone` and `whatsapp` on public `GET /api/artisans` / `GET /api/artisans/[id]` responses when `preferredMethod === "platform"`.
   - Check `artisan.approvalStatus === "approved"` inside public `GET /api/products?artisanId=...`.

## Phase 3 — P2 Quality, SEO, Media & Test Coverage
6. **Build Automated Test Suite:** Add Vitest + React Testing Library + Playwright smoke tests covering `extractCraftFromSpeech`, Zod schemas, unauth `401`/role `403` route tests, privacy gating on heritage, and E2E customer/artisan/admin flows.
7. **Complete Incomplete Modules or Remove Dead Schemas:**
   - Implement `GET/PATCH /api/notifications` + Navbar bell UI (since `enquiries` already writes notifications) and `POST/GET /api/reviews` on completed orders, or clearly mark `services` collection deprecated if embedded `servicesOffered` suffices.
8. **SEO, Performance & Accessibility Hardening:**
   - Add `app/robots.ts` and `app/sitemap.ts`, optimize `2 MB` PNG logos and `12.6 MB` journey JPEGs (compress / generate `< 300 KB` WebP/JPEG variants), switch Cloudinary `<img>` tags to `next/image`, remove unused `three`, `@types/three`, and starter SVGs.
   - Add `<label htmlFor>` bindings across all form inputs, focus-trap/restore in `ImageLightbox`, and unify legacy `#1c2536` colors onto `#1f211f` editorial palette tokens.
   - Replace in-memory rate limiter (`lib/utils.ts`) with Upstash Redis / Vercel KV or persistent store for production serverless safety.
