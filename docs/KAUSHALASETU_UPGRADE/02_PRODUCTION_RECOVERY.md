# Phase B — Production Recovery Report

## 1. Root Cause Investigation (`https://kaushalasetu.vercel.app/` HTTP `500` APIs)
During revalidation, `GET /api/categories` returned `HTTP 200` (`5` MongoDB documents, `isFallback: false`), whereas **all 9 probed API routes** that import `@/lib/auth/firebase-admin` or `@/lib/auth/server` (`/api/health`, `/api/artisans`, `/api/artisans/invalid-id`, `/api/heritage`, `/api/products`, `/api/enquiries`, `/api/orders`, `/api/admin/stats`, `/api/auth/session`) returned **`HTTP 500` with `Content-Length: 0`** before entering handler error-handling blocks.

Compiled bundle inspection (`.next/server/chunks/` & `.nft.json`) identified three contributing factors:
1. **Top-level ESM `firebase-admin` Subpath Imports Under Turbopack + pnpm:** `mongodb` was emitted as synchronous CJS `require("mongodb-HASH")`, whereas `firebase-admin/app` and `firebase-admin/auth` (which declare `"import": "./lib/esm/..."` conditional exports in `firebase-admin@14.5.1`) were emitted as async hashed ESM `import("firebase-admin-HASH/app")` symlinks inside `.next/node_modules/`. Any Serverless Function importing `@/lib/auth/firebase-admin` or `@/lib/auth/server` loaded `firebase-admin` at cold start even on public routes (`/api/health`, `/api/artisans`, `/api/artisans/invalid-id`).
2. **Shallow Health Check:** `app/api/health/route.ts` only checked env string truthiness (`isFirebaseAdminConfigured()`) without verifying `getFirebaseAdminAuth()` initialization or project ID consistency (`NEXT_PUBLIC_FIREBASE_PROJECT_ID === FIREBASE_ADMIN_PROJECT_ID`).
3. **Unused Heavy `three` Packages & Package Manager Ambiguity:** Removed unused `three` & `@types/three` from `package.json`; note `package-lock.json` remains in sync with `npm` while `pnpm-workspace.yaml` / `packageManager: "pnpm@11.7.0"` exists.

---

## 2. Implemented Corrections
1. **[lib/auth/firebase-admin.ts](file:///d:/Projects/KAUSHALASETU/lib/auth/firebase-admin.ts):**
   - Replaced static ESM top-level imports of `firebase-admin/app` & `firebase-admin/auth` with lazy CJS `createRequire(import.meta.url)` inside `loadFirebaseAdminModules()` (`nodeRequire("firebase-admin/app")` & `nodeRequire("firebase-admin/auth")`).
   - Added `checkFirebaseAdminHealth()` returning `{ configured, initialized, projectIdConsistent, errorCode? }` without throwing or leaking secrets.
   - Confirmed via `npm run build` that `@vercel/nft` still traces all `firebase-admin` files (`nft files: 673, has firebase-admin: true`).
2. **[app/api/health/route.ts](file:///d:/Projects/KAUSHALASETU/app/api/health/route.ts):**
   - Upgraded `/api/health` to actively verify Firebase Admin initialization (`checkFirebaseAdminHealth()`) alongside MongoDB `ping` and Cloudinary env presence, logging non-secret errors cleanly.
3. **[package.json](file:///d:/Projects/KAUSHALASETU/package.json):**
   - Removed unused `three` and `@types/three` dependencies.

---

## 3. Local Verification Results
- `npm run build`: **PASSED (`BUILD_EXIT=0`)**.
- `.next/server/app/api/health/route.js.nft.json`: Verified `firebase-admin` traced (`true`).
- `GET http://localhost:3196/api/health` (`next start`): **`HTTP 200`** — `{"ok":true,"data":{"status":"ok","services":{"database":{"configured":true,"connected":true},"firebaseAdmin":{"configured":true,"initialized":true,"projectIdConsistent":true},"cloudinary":{"configured":true}}}}`.
- `GET http://localhost:3196/api/admin/stats` (unauth): **`HTTP 401`** `UNAUTHENTICATED`.

---

## 4. Production Deployment Status (`https://kaushalasetu.vercel.app/`) — Owner Actions Required
Vercel CLI (`NO_VERCEL_CLI`) and Vercel Dashboard runtime logs are external to this workspace; therefore live production recovery verification is **BLOCKED / NOT VERIFIED** until the owner deploys these changes:
1. Push updated commits to `origin/main` (`https://github.com/SharathcAcharya/KAUSHALASETU.git`) to trigger Vercel Production rebuild.
2. In **Vercel Dashboard -> Project Settings -> Environment Variables (Production)**, verify all variables from `.env.example` are set (`MONGODB_URI`, `MONGODB_DB=kaushalasetu`, `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` with `\n` newlines, `CLOUDINARY_*`, `NEXT_PUBLIC_APP_URL=https://kaushalasetu.vercel.app`).
3. In **Firebase Console -> Authentication -> Settings -> Authorized domains**, confirm `kaushalasetu.vercel.app` is listed so Google Popup OAuth succeeds.
4. After redeploy, verify `GET https://kaushalasetu.vercel.app/api/health`, `/api/categories`, `/api/artisans`, `/api/heritage`, `/api/products`, and test actual Google Sign-In on `/login`.
