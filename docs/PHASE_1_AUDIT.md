# KaushalaSetu — Phase 1 Complete Codebase Audit

**Date:** 2026-12-30  
**Target Environment:** Next.js `16.5.0` (App Router, Turbopack), React `19.3.1`, TypeScript, Firebase Authentication, MongoDB Atlas, Cloudinary, Vercel (`https://kaushalasetu.vercel.app/`)  
**Latest Production Commit Verified:** `a8e4b72`

---

## 1. Status of Previously Reported Issues (Revalidated Against Current Code & Live Vercel)

| Lead | Current Revalidation Result |
|---|---|
| Google Auth / `/api/auth/session` `503`/`401` | **Already Fixed & Live (`a8e4b72`):** Root cause was `ERR_REQUIRE_ESM` (`firebase-admin@14.5.1` → `jwks-rsa@4.1.0` → ESM-only `jose@6.3.0`) + Node 26 `SlowBuffer` removal. Resolved via `package.json` `engines: 24.x` and `jwks-rsa>jose: ^4.15.9` override. Live `/api/health` returns `200`, `status: "ok"`, `firebaseAdmin.initialized: true`. |
| COOP `window.closed` warning | **Mitigated:** `Cross-Origin-Opener-Policy: same-origin-allow-popups` is active in `next.config.ts` and live Vercel headers; popup error codes are mapped in `/login`. |
| Artisan image upload `401` / Google-only error | **Already Fixed Locally (`components/upload/cloudinary-image-upload.tsx` + `auth-provider.tsx`):** Fixed stale `getIdToken()`, added `ensureSession()` + `forceRefresh` retry, `413` oversized handling, and removed Google-only `authRequired` text. |
| Admin access | **Verified Configured & Protected:** Active MongoDB `admin` user (`role: "admin"`, `isActive: true`) exists; `/dashboard/admin` redirects unauthenticated visitors to `/login` and enforces `verifyRequestAuth(req, ["admin"])` on all `/api/admin/*` APIs. |

---

## 2. Module-by-Module Audit

| Module | Current implementation | Verified issue | Root cause | Severity | Recommended fix |
|---|---|---|---|---|---|
| Error Boundaries (`app/error.tsx`) | No route/segment error boundary present | Unhandled runtime/chunk errors fall back to default unstyled Next.js error screen | Missing `app/error.tsx` client boundary | **P1** | Add Kannada-first `app/error.tsx` with Reset & Home recovery buttons |
| Customer Enquiries (`app/api/enquiries/route.ts`, `app/enquiries/new/page.tsx`) | Public/auth `POST` with IP rate limit (`10/min`); form pre-fills only initial `useState` | Duplicate identical enquiries can be submitted within minutes; signed-in customer `displayName`/`phone`/`location` don't sync after async auth; deep-linked `?artisanId=` not guaranteed if beyond first 24 artisans; no direct-contact consent confirmation | Missing duplicate-check window in `POST /api/enquiries`, missing post-auth `useEffect` field sync and fallback artisan fetch in `/enquiries/new` | **P1** | Add 10-minute duplicate enquiry check (`409 DUPLICATE_ENQUIRY`), add `{ artisanId: 1, contactDetails: 1, createdAt: -1 }` index, sync customer profile fields after auth, fetch `?artisanId` directly if absent, add explicit contact-sharing consent checkbox |
| Server Auth Helpers (`lib/auth/server.ts`) | Exports `verifyRequestAuth` and `getOptionalAuth` | Lacks explicit consolidated semantic helper wrappers (`getAuthenticatedUser`, `requireAuthentication`, `requireRole`, `requireArtisanOwnership`) for consistent route reuse | Route handlers inline artisan ownership lookup (`cols.artisans.findOne`) | **P2** | Export reusable `getAuthenticatedUser`, `requireAuthentication`, `requireRole`, and `requireArtisanOwnership` alongside existing `verifyRequestAuth` / `getOptionalAuth` |
| Artisan Onboarding (`app/register/artisan/page.tsx`) | Voice-first + Manual entry, draft save, profile/portfolio upload, submit `POST /api/artisans` | Manual/review mode submits directly without a public listing preview card or explicit consent notice when sharing public phone/WhatsApp | Profile preview card omitted from review step | **P2** | Add compact Kannada/English Profile Preview card above submit and explicit public-contact consent checkbox when `preferredMethod` exposes phone/WhatsApp |
| Artisan Dashboard (`app/dashboard/artisan/page.tsx`) | Profile edit, portfolio & product uploads, product create/edit/delete, enquiries, orders, heritage | `loadData()` and `handleUpdateEnquiryStatus` / `handleDeleteProduct` fail silently on network/auth errors (`401`/`503`) | Missing status error banner on dashboard actions & initial fetch | **P2** | Surface `actionError` banner when `loadData()` or mutations return `401`/`403`/`503`/error |
| Digital Heritage Vault (`app/heritage/page.tsx`, `app/heritage/[id]/page.tsx`, `app/api/heritage/[id]/route.ts`) | Private-by-default (`containsSensitiveInfo: true`), admin-only public approval, owner edit & soft-archive, audit trail | No dedicated cultural attribution/ownership consent reminder on heritage creation form (only redaction checkbox) | Attribution/consent reminder absent in `heritage/page.tsx` creation form | **P2** | Add bilingual cultural consent & attribution confirmation note above upload/submit |
| Admin Access & Documentation (`docs/ADMIN_ACCESS.md`) | Protected `/dashboard/admin` + `/api/admin/*` routes (`role: "admin"`) | Dedicated `docs/ADMIN_ACCESS.md` operational guide does not yet exist | Document not created in repo root `docs/` | **P2** | Create `docs/ADMIN_ACCESS.md` covering role storage, authorized provisioning without public backdoors, and troubleshooting |
| Public Artisan Discovery (`app/artisans/page.tsx`, `app/artisans/[id]/page.tsx`, `lib/auth/privacy.ts`) | Filters by query/category/district/service; `sanitizeArtisanForViewer` redacts phone/WhatsApp unless explicitly selected | `contactPreferences` redaction verified safe; no functional bug | N/A | **P3** | Keep intact and cover with regression tests |
| PWA & Service Worker (`app/manifest.ts`, `public/sw.js`) | Caches offline fallback + static icons/brand only; bypasses `/api/`, `/dashboard`, `/login` | Functional and safe; no API/auth cache leaks | N/A | **P3** | Keep intact and verify in Playwright |

---

## 3. Concise Phase 1 Implementation Plan

1. **Create `app/error.tsx`:** Bilingual Kannada/English recovery UI for unexpected client errors.
2. **Consolidate Auth & Ownership Helpers (`lib/auth/server.ts`) & Indexes (`lib/db/collections.ts`):** Add `getAuthenticatedUser`, `requireAuthentication`, `requireRole`, and `requireArtisanOwnership`, plus `{ artisanId: 1, contactDetails: 1, createdAt: -1 }` enquiry index.
3. **Harden Customer Enquiry Flow (`app/api/enquiries/route.ts`, `app/enquiries/new/page.tsx`, i18n):** Prevent 10-minute duplicate enquiry submissions (`409`), sync signed-in customer info after auth, fetch `?artisanId` directly if missing from initial list, and add direct-contact consent confirmation.
4. **Enhance Artisan Onboarding, Dashboard Resilience & Heritage Consent (`app/register/artisan/page.tsx`, `app/dashboard/artisan/page.tsx`, `app/heritage/page.tsx`, i18n):** Add Profile Preview & public-contact consent in onboarding, non-blocking error feedback in Artisan Dashboard, and cultural attribution consent guidance in Heritage Vault.
5. **Tests & Docs:** Add Vitest integration/unit tests for duplicate enquiry rejection (`409`), consolidated `requireArtisanOwnership` helper (`403` vs `200`), and contact redaction privacy; create `docs/ADMIN_ACCESS.md`, `docs/PHASE_1_UAT.md`, and `docs/PHASE_1_COMPLETION_REPORT.md`; run full lint, typecheck, Vitest, build, and Playwright checks.
