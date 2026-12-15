# 15 — Existing Tests, Verification Results & QA Gaps

## 1. Automated Test Suite Inventory
- **Unit / Integration / E2E Test Framework:** **NOT IMPLEMENTED.** `package.json` contains zero test dependencies (no Jest, Vitest, Testing Library, Playwright, or Cypress) and no `"test"` script (`package.json#L5-L10`).
- **CI/CD Automated Gate:** No `.github/workflows/` test pipeline verified in workspace.

---

## 2. Checks Actually Executed During This Audit

| Check | Command / Target | Scope | Outcome | Notes |
|---|---|---|---|---|
| **ESLint** | `npm run lint` | Entire Next.js workspace | **PASSED (`exit 0`)** | Zero lint errors or warnings. |
| **TypeScript Typecheck** | `npx tsc --noEmit` | Entire codebase (`strict: true`) | **PASSED (`exit 0`)** | Zero type errors. |
| **Local Prod API Health** | `GET http://localhost:3199/api/health` (`next start`) | Service env + MongoDB ping | **PASSED (`HTTP 200`)** | `database.connected: true`, `firebaseAdmin.configured: true`, `cloudinary.configured: true`. |
| **Local Prod Public Read APIs** | `GET /api/categories`, `/api/artisans`, `/api/heritage`, `/api/products`, `/api/artisans/invalid-id` (`next start`) | MongoDB reads + ID validation | **PASSED (`HTTP 200` / `HTTP 400`)** | Returned real MongoDB collections + expected `INVALID_ID` `400`. |
| **Local Prod Auth/Validation Guards** | Unauth `GET /api/admin/stats`, `/api/enquiries`, `/api/orders`, `POST /api/upload`, `POST /api/enquiries` `{}` (`next start`) | Unauth `401` + Zod `400` | **PASSED (`HTTP 401` / `HTTP 400`)** | Server RBAC + Zod validation verified on unauthenticated/invalid calls. |
| **MongoDB Atlas Read-Only Inspection** | Node script checking collection counts & indexes | `kaushalasetu` DB | **PASSED** | `10` collections, all `ensureIndexes` present (`querySrv` required Google/Cloudflare DNS fallback locally). |
| **Cloudinary API Ping** | `cloudinary.api.ping()` | `.env` credentials | **PASSED (`ok`)** | Credentials valid & reachable. |
| **Production Dependency Security Audit** | `npm audit --omit=dev --json` | Production dependencies | **4 HIGH VULNERABILITIES** | All 4 via `@grpc/grpc-js` under `@firebase/firestore` inside `firebase@^13.4.0`. |
| **Live Production Probes (`https://kaushalasetu.vercel.app/`)** | HTTP GET across pages & APIs | Deployed production site | **MIXED / CRITICAL API FAILURE** | Pages (`/`, `/artisans`, `/heritage`, `/login`, `/register`, `/enquiries/new`, `/manifest.webmanifest`, `/sw.js`) & `/api/categories` returned `200`; **9 API routes (`/api/health`, `/api/artisans`, `/api/heritage`, `/api/products`, `/api/enquiries`, `/api/orders`, `/api/admin/stats`, `/api/auth/session`, `/api/artisans/invalid-id`) returned `HTTP 500` empty body**; `/robots.txt` & `/sitemap.xml` `404`. |

---

## 3. QA Coverage Matrix for the 25 Core Platform Workflows

Because no automated test suite exists and live authenticated mutations / browser E2E were not executed against production user accounts during this read-only audit, interactive authenticated workflows remain `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` (or `BROKEN` on live Vercel where `/api/*` fails):

1. **Homepage Kannada-First Rendering & Language Switch (`kn`/`en`/`tcy`):** Code + HTTP `200` verified (`IMPLEMENTED AND VERIFIED`); interactive switching persistence unexecuted in browser.
2. **Homepage Hero Viewport Fit (320px–1920px):** CSS verified (`min-h-[calc(100svh-var(--header-height))]`); live visual screenshot audit not re-run in this session.
3. **Goldsmith 5-Stage & Woodcraft 5-Stage Journeys:** Code & image assets verified; scroll/click transitions `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`.
4. **Google OAuth Sign-In + Session Sync:** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` locally; **BROKEN** on live (`/api/auth/session` `500`).
5. **Email/Password Sign-Up, Sign-In & Password Reset:** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` locally; **BROKEN** on live.
6. **Customer / Retailer Registration (`/register/customer`):** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`.
7. **Artisan Onboarding & Self-Role Upgrade (`/register/artisan`):** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` (note: hides photo upload before auth).
8. **Pending Artisan Status & Order Blocking:** Backend + UI guard inspected (`IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`).
9. **Hydration-Safe Auth Navigation:** Code pattern verified (`AuthStatus` 3-state); browser console hydration trace unrun in this session.
10. **Artisan Directory Search & Multi-Filter (`/artisans`):** Verified locally `200`; **BROKEN** on live (`500`).
11. **Artisan Profile, Products, Lightbox & Bookmark:** Profile `GET` verified locally (`INVALID_ID` `400`); Bookmark `POST` `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`.
12. **Artisan Profile & Portfolio Editing (`/dashboard/artisan`):** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` (lacks client `customer` role redirect).
13. **Cloudinary Image Upload (`POST /api/upload`):** Unauth `401` + `cloudinary.api.ping()` verified; authenticated JPEG/PNG/WebP upload & magic-byte rejection tests unexecuted.
14. **Voice-Assisted Smart Profile & Product Extraction:** Regex extractor & Web Speech component inspected; mic capture untested (`IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`).
15. **Smart Product Creation & Soft Delete (`/api/products`):** DB read `200` verified (`1` product); create/delete unexecuted (`IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`).
16. **Digital Heritage Vault Public Browse & Privacy Filter:** Verified locally `200` (`KS-HER-002`); **BROKEN** on live (`500`).
17. **Heritage Creation, Sensitive Flagging & Admin Redaction/Approval:** Code verified; **PARTIALLY IMPLEMENTED** (artisan/coordinator private draft management UI missing).
18. **Customer Enquiry Submission (Public + Signed-In):** `400` validation verified locally; successful submission + notification write unexecuted.
19. **Enquiry Triage & Internal Notes (Artisan / Coordinator):** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`.
20. **Order Creation & Customer Order Tracking:** **PARTIALLY IMPLEMENTED / BROKEN LINKAGE** (Artisan form omits `enquiryId`/`customerId`, starving Customer Dashboard of artisan-created orders).
21. **Coordinator Dashboard Workflow (`/dashboard/coordinator`):** `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED` (read-only view except enquiry notes/status; cannot edit artisan profiles).
22. **Admin Governance (Role Switching, Artisan Approval, Seed/Clear):** Unauth `401` verified locally; admin actions `IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED`.
23. **PWA Offline Fallback & Service Worker Cache:** `/manifest.webmanifest`, `/sw.js`, `/offline` verified `200`; offline airplane-mode & install prompt unexecuted.
24. **SEO Crawling (`robots.txt`, `sitemap.xml`, Dynamic Meta):** **NOT IMPLEMENTED** (`404`).
25. **Vercel Analytics & Speed Insights Data Collection:** **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** locally; absent from live `/` HTML.
