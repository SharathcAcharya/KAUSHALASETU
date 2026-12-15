# Phase A — Controlled Implementation Plan

This plan sequences all fixes and upgrades cleanly across Phases B–G, preserving all existing Firebase, MongoDB, Cloudinary, and editorial craft journey investments without destructive database operations.

---

## Phase B — Production Recovery
1. **Refactor `lib/auth/firebase-admin.ts` & `lib/auth/server.ts`:**
   - Remove top-level static `firebase-admin/app` & `firebase-admin/auth` imports so public API routes (`/api/health`, `/api/artisans`, `/api/heritage`, `/api/products`, `/api/artisans/[id]`, `/api/enquiries` POST) do NOT eagerly load `firebase-admin` ESM modules at Vercel serverless cold start.
   - Load `firebase-admin` via CJS `createRequire` / lazy dynamic resolution inside `getFirebaseAdminAuth()` wrapped in safe diagnostics, plus surface non-secret config checks (`FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` format validation).
   - Add `runtime = "nodejs"` note (note: `cacheComponents: true` in `next.config.ts` forbids `export const runtime = 'nodejs'` segment config on App Router routes per Next 16.5.0 docs — rely on Node default and clean `serverExternalPackages` / CJS import instead!).
2. **Resolve Lockfile & Dependency Config:**
   - Remove unused `three` and `@types/three` from `package.json`.
   - Remove redundant `"firebase-admin"` / `"mongodb"` from `next.config.ts#L5` `serverExternalPackages` only if verified clean with Next 16.5.0 defaults (Next 16 already auto-externalizes `firebase-admin` & `mongodb`; test `npm run build` locally to inspect `.next/server/chunks/` emitted requires!).
   - Keep structured non-secret error logging (`console.error("[API] ...")`) in route catch blocks and verify `/api/health` runs an active `getFirebaseAdminAuth()` initialization check (safely caught so `/api/health` reports `{ firebaseAdmin: { configured, initialized } }` with HTTP `200` / `503` detail, never `500` empty body!).
3. **Verify Locally & Document Deployment Checklists (`02_PRODUCTION_RECOVERY.md`):**
   - Run `npm run build` + `next start` tests across all 9 APIs + unauth `401`.
   - Note: Live `kaushalasetu.vercel.app` redeployment & Firebase Authorized Domains check require owner push/Vercel Dashboard access unless deployment pipeline is available.

---

## Phase C — Security & Core Business Workflows (`03_SECURITY_REMEDIATION.md`)
1. **Durable MongoDB TTL Rate Limiter (`lib/rate-limit.ts` + `collections.ts`):**
   - Replace in-memory `Map` with a MongoDB `rateLimits` collection (`expireAt` TTL index) plus clean in-memory fallback when DB is unconfigured, applied to `/api/enquiries` (POST), `/api/auth/session` (POST), `/api/auth/register/customer` (POST), and `/api/upload` (POST). Zero paid dependencies!
2. **Artisan Role Isolation & Deliberate Onboarding (`app/dashboard/artisan/page.tsx`, `app/dashboard/customer/page.tsx`, `app/api/artisans/route.ts`):**
   - Block `customer` role from rendering `/dashboard/artisan`, offering an intentional CTA to `/register/artisan`.
   - Require `confirmBecomeArtisan: true` when an existing `customer` submits `POST /api/artisans` (preventing accidental background role flips).
   - Sync `CustomerDashboardPage`, `Register` forms, and `NewEnquiryPage` state cleanly when `appUser` finishes loading.
3. **Enquiry-to-Order Linkage (`app/api/orders/route.ts`, `app/api/orders/[id]/route.ts`, `app/dashboard/artisan/page.tsx`, `app/dashboard/coordinator/page.tsx`, `app/dashboard/customer/page.tsx`):**
   - When `enquiryId` is supplied on `POST /api/orders`, look up the `EnquiryDoc` in MongoDB, verify `enquiry.artisanId` matches target artisan, automatically inherit `customerId` (`enquiry.customerId`) and `customerName`, prevent duplicate active (non-cancelled) order creation for the same `enquiryId` (`409 Conflict`), and update `enquiry.status = "confirmed"`.
   - Allow coordinators (`app/dashboard/coordinator/page.tsx`) and approved artisans (`app/dashboard/artisan/page.tsx`) to click **"Convert to Order"** directly from an enquiry row!
   - Enforce customer ownership in `GET /api/orders` (`customerId: auth.user._id`) and verify cross-customer isolation (`403` / empty filtered).
4. **Contact Privacy, Product Visibility & Coordinator Heritage Scope:**
   - Redact `contactPreferences.phone` and `whatsapp` on public `GET /api/artisans` & `GET /api/artisans/[id]` whenever `preferredMethod === "platform"`.
   - In public `GET /api/products`, join/filter against `artisans` having `approvalStatus: "approved"` and `visibility: "public"`.
   - In `app/api/heritage/[id]/route.ts`, restrict `coordinator` GET (private) & PATCH access to records they created OR belonging to artisans where `managedByCoordinatorId` equals `auth.user._id`.

---

## Phase D — Complete Kannada-First Experience (`04_KANNADA_I18N_AUDIT.md`, `05_KANNADA_TRANSLATION_GLOSSARY.md`)
1. Audit & eliminate hardcoded English labels (`"Email *"`, `"yrs"`, `"photos"`, `"Retailer"`, `"Onboarded"`, mixed inline `locale === "en"` strings) across all pages & components.
2. Expand `lib/i18n/types.ts`, `kn.ts`, `en.ts`, and reviewed `tcy.ts` overrides using clear, artisan-friendly Kannada terminology (`ನೋಂದಣಿ`, `ಕುಶಲಕರ್ಮಿ`, `ಅನುಭವ`, `ಕೌಶಲ್ಯಗಳು`, `ಸೇವೆಗಳು`, `ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ`, `ಸಲ್ಲಿಸಿ`, `ಉಳಿಸಿ`, `ವಿಚಾರಣೆ`, `ಆರ್ಡರ್`, `ಖಾಸಗಿ`, `ಪರಂಪರೆ`, `ಧ್ವನಿ ಸಹಾಯ`).
3. Create `docs/KAUSHALASETU_UPGRADE/KANNADA_TRANSLATION_GLOSSARY.md` (and `05_KANNADA_TRANSLATION_GLOSSARY.md`) tracking review status (`Needs native Kannada/Tulu human review`).
4. Verify CSS wrapping (`overflow-wrap: anywhere` / `break-words` where needed) and no hydration mismatch across language persistence.

---

## Phase E — Kannada Voice-Assisted Artisan Onboarding (`06_VOICE_ONBOARDING_SPECIFICATION.md`, `07_VOICE_TEST_RESULTS.md`, `08_ARTISAN_REGISTRATION_WORKFLOW.md`)
1. Implement clean modular voice architecture:
   - `lib/voice/onboarding-schema.ts`: typed schema for guided onboarding draft (`displayName`, `location`, `district`, `primaryCraft`, `craftCategories`, `skills`, `experienceYears`, `experienceNeedsConfirmation`, `servicesOffered`, `description`, `preferredContactMethod`, `phone`, `whatsapp`, `languagesSpoken`).
   - `lib/voice/speech-provider.ts`: provider abstraction (`SpeechProvider`) implementing browser `WebSpeechProvider` (`kn-IN`, `en-IN`) + clear capability/browser limitation matrix + graceful fallback.
   - `lib/voice/artisan-field-extractor.ts`: improved deterministic Kannada/English extractor (reusing & sharing helpers with `craft-extractor.ts` without duplicating logic!) that detects ambiguous numbers (e.g. `10 or 20`), splits multi-skill phrases, maps Kannada/English craft & service words, and **never guesses missing fields**.
   - `lib/voice/onboarding-conversation.ts`: 8+ step Kannada-first state machine + craft-adapted service follow-up questions (Goldsmith, Woodcraft, Blacksmith, Stone Sculpture, Other) + missing-field follow-up prompts.
   - `components/voice/artisan-onboarding-assistant.tsx`: warm, approachable, low-tech-friendly guided voice UI (large mic button, animated listening indicator, Kannada prompts, live recognized transcript, inline transcript edit, repeat/retry/skip/manual fallback, mic permission instructions, full Kannada review & confirm preview, explicit privacy notice).
2. Upgrade `app/register/artisan/page.tsx`:
   - Entry choice: **೧. ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ** vs **೨. ಕೈಯಾರೆ ನೋಂದಣಿ**.
   - `localStorage` draft persistence so incomplete artisan registration resumes seamlessly across login/reload without losing entered/spoken details.
   - Separate, clear guided photo upload step (profile & multiple portfolio photos via Cloudinary after auth, or clear step guidance when registering via email/password + immediate photo step post-submit).

---

## Phase F — Heritage Vault, Notifications, Artisan Dashboard & Workflows (`09_CUSTOMER_AND_ARTISAN_WORKFLOWS.md`, `10_HERITAGE_VAULT_WORKFLOW.md`)
1. **Notifications Module (Complete):**
   - Add `app/api/notifications/route.ts` (`GET`, `PATCH` mark-all-read) & `app/api/notifications/[id]/route.ts` (`PATCH` mark read).
   - Emit notifications on enquiry submission, enquiry status updates (to customer when `customerId` present), order creation/status updates (to customer), and heritage review decisions (to artisan creator), never leaking `internalNotes` to customers.
   - Add Notification bell/dropdown in `Navbar` + notification panel in Artisan & Customer dashboards.
2. **Heritage Vault Full Artisan/Coordinator Workflow:**
   - Extend `HeritageDesignDoc` schema & PATCH/GET to support `adminFeedback`, multi-photo uploads (up to 12) in create/edit form, artisan/coordinator private draft editing (`visibility`, `containsSensitiveInfo`, `redactionNotes`, `photos`), **"Submit for Review"** action, and owner status/feedback display inside `/heritage` (`My Records` tab) and `/dashboard/artisan`.
   - Restrict coordinators cleanly to their own + `managedByCoordinatorId` records.
   - Keep `reviews` explicitly deferred (with clean documentation noting pilot focus on verified enquiries/orders rather than unverified empty UI; remove dead misleading assumptions).
3. **Artisan Dashboard Reorganization:**
   - Clear Kannada tabbed/section navigation: `ನನ್ನ ಪ್ರೊಫೈಲ್`, `ನನ್ನ ಕೌಶಲ್ಯಗಳು`, `ನನ್ನ ಸೇವೆಗಳು`, `ನನ್ನ ಕೆಲಸದ ಫೋಟೋಗಳು`, `ಗ್ರಾಹಕರ ವಿಚಾರಣೆಗಳು`, `ನನ್ನ ಆರ್ಡರ್‌ಗಳು`, `ನನ್ನ ಪರಂಪರೆ ದಾಖಲೆಗಳು`, `ಅಧಿಸೂಚನೆಗಳು`, `ಖಾತೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳು` + onboarding completion checklist banner.

---

## Phase G — SEO, Performance, Accessibility, Automated Testing & Real-World Test Plan (`11`–`17`)
1. **Cleanup & SEO/Media Optimization:**
   - Add `app/robots.ts` and `app/sitemap.ts`.
   - Optimize oversized `public/brand/` and `public/journey/` images if `sharp` or image tools are safe (check first, preserving visual quality and aspect ratios), switch `<img>` to `next/image` where safe, delete unused starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
   - Add Skip-to-Content link in `app/layout.tsx`, `htmlFor` bindings across forms, `ImageLightbox` focus trap & return, and unify legacy `#1c2536` hex values.
2. **Automated Testing Suite:**
   - Install `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`.
   - Write comprehensive **Unit Tests** (i18n completeness/fallback, voice extraction, missing-field follow-ups, Zod schemas, rate limiter logic, contact privacy sanitizer) and **API Integration / Route Handler Tests** (mocking DB/Firebase Auth cleanly without touching production DB!) and **Playwright E2E Smoke & Voice Fallback Tests** (running against local test server with safe test/mock routes).
3. **Real-World Kannada User Test Plan & Final Readiness:**
   - Run lint, `tsc --noEmit`, `npm run build`, Vitest, and Playwright; verify live routes cleanly; prepare detailed `14_REAL_WORLD_USER_TEST_PLAN.md` (marking real human Kannada tests `NOT VERIFIED` until executed with 5 human testers) and `17_FINAL_PRODUCT_READINESS_REPORT.md`.
