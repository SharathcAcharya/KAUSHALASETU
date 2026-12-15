# 17 — Technical Debt, Problems & Missing Features

## A. Critical Problems (Fix Immediately)
1. **Live Production APIs Returning HTTP 500 (`https://kaushalasetu.vercel.app/`):** `/api/health`, `/api/artisans`, `/api/heritage`, `/api/products`, `/api/enquiries`, `/api/orders`, `/api/admin/stats`, `/api/auth/session`, `/api/artisans/invalid-id` all return `HTTP 500` with `Content-Length: 0` on live Vercel, breaking all dynamic discovery, auth, vault, enquiries, and dashboards in production (while `/api/categories` returns `200` and local `next start` returns `200`).
2. **Enquiry-to-Order Customer Linkage Broken (`app/dashboard/artisan/page.tsx#L281-L290` vs `app/api/orders/route.ts#L15`):** Artisan order creation never links `enquiryId` or `customerId`. `GET /api/orders` filters customer view by `{ customerId: auth.user._id }`, so customers cannot see artisan-created orders.
3. **Artisans & Coordinators Have No UI to Manage Private Heritage Records:** Private/draft heritage entries (`POST /api/heritage` defaults to `visibility: "private"`) disappear from public `/heritage` and are unreachable in `/dashboard/artisan` and `/dashboard/coordinator`.
4. **Live Vercel Missing Latest Commit / Analytics Scripts:** Live `/` HTML lacks `_vercel/insights` and `_vercel/speed-insights`, showing production deployment is out-of-sync or telemetry is unconfigured.

## B. Functional Gaps (High Priority)
1. **Customer Role Can Enter `/dashboard/artisan` (`app/dashboard/artisan/page.tsx#L364`):** Customer dashboard even renders an entry button (`app/dashboard/customer/page.tsx#L125-L127`); saving on `/dashboard/artisan` converts a `customer` into an `artisan`.
2. **Coordinator Cannot Edit Assigned Artisan Profiles via UI:** `POST /api/artisans` supports `targetArtisanId` for coordinators (`app/api/artisans/route.ts#L142-L193`), but `CoordinatorDashboardPage` only displays read-only links + enquiry triage.
3. **Notification UI & Read APIs Missing (`notifications` collection):** `POST /api/enquiries` inserts notifications into MongoDB, yet zero GET/PATCH APIs or bell/inbox UIs read them.
4. **Verified Review & Rating System Missing (`reviews` collection):** Schema and index exist (`lib/db/collections.ts#L181`), zero API routes or UI exist.
5. **Structured Services Collection Unused (`services` collection):** Schema and index exist (`collections.ts#L96`), zero API routes or UI use it.
6. **Dashboard Form State Desync on Auth Hydration (`app/dashboard/customer/page.tsx#L49-L54`, `app/register/*`, `app/enquiries/new/page.tsx`):** `useState(appUser?.displayName || "")` does not sync via `useEffect` if `appUser` resolves after first mount.
7. **Automated Testing Missing (`NOT IMPLEMENTED`):** Zero unit, integration, or E2E tests exist (`package.json`).
8. **Guest Enquiry Reference Images Disabled (`app/enquiries/new/page.tsx#L223`):** Unauthenticated visitors cannot attach reference images cleanly without first signing in.
9. **SEO Essentials Missing (`404` on `/robots.txt` & `/sitemap.xml`) + Client-Side Public Pages:** Artisan and Heritage pages render via `"use client"` + `useEffect`, omitting per-item SSR metadata and JSON-LD.

## C. Technical Debt & Medium/Low Cleanup Items
1. **Orphaned Packages & Public Starter SVGs:** Remove unused `three`, `@types/three` (`package.json`), unused `/api/upload/sign` or integrate it consistently, and 5 starter `public/*.svg` files.
2. **Legacy Hex Colors Across Secondary Pages:** Unify `#1c2536` / `#546070` / `#9e4f28` / `#e2d8c8` remnants onto the editorial palette (`#1f211f`, `#77746d`, `#a65e45`, `#dcd4c4`).
3. **Hardcoded English Labels & Mixed i18n:** Move `"Email *"`, `"yrs"`, `"photos"`, `"Retailer"`, `"Onboarded"`, and inline ternary strings into `lib/i18n/*`.
4. **Heavy Uncompressed Media (`12.6 MB`):** Optimize `2.0 MB` official PNG logo duplicates and `650–920 KB` journey JPEGs; adopt `next/image` for Cloudinary photos.
5. **Accessibility Hardening:** Add `htmlFor`/`id` label bindings on all inputs, `ImageLightbox` focus trap & focus restoration, and Skip-to-Content link.
6. **Code Collision & Index Hardening:** Add retry/nanoid for `designCode`/`orderNumber`/`referenceCode`, add `orders.customerId` + `artisans.managedByCoordinatorId` indexes, fix `admin/stats` coordinator query limit.
7. **Horizontal Coordinator Isolation on Heritage (`PATCH /api/heritage/[id]`):** Restrict coordinators to records belonging to themselves or their `managedByCoordinatorId` artisans.

## D. Future Growth Opportunities (Post-Pilot)
- WhatsApp Business / SMS notification dispatch on enquiry submission (`POST /api/enquiries`).
- In-browser canvas redaction/blurring tool for historical notebook scans before Cloudinary upload.
- Server-rendered SSR/ISR SEO pages for artisan profiles and public vault designs with Kannada/English OpenGraph tags.
- Expanded Tulu (`tcy`) vocabulary review with native Coastal Karnataka speakers.
