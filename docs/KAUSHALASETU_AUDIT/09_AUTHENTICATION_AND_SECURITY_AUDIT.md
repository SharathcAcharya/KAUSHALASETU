# 09 — Authentication, RBAC & Security Audit

## 1. Environment Configuration Audit (Variable Names & Status Only)
Inspected `.env` and `.env.example` locally without printing or exposing any credential values:
- **`.env` (exists locally, ignored by `.gitignore` pattern `.env*`):** All `16` inspected keys are `CONFIGURED` (`MONGODB_URI`, `MONGODB_DB`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_measurementId`, `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_APP_URL`).
- **`.env.local` & `.env.production`:** Absent (`MISSING`); `.env` supplies local env.
- **Note:** `NEXT_PUBLIC_FIREBASE_measurementId` exists in `.env` cleanly as optional measurement ID, while `.env.example` lists 15 core keys.

---

## 2. Security Controls Verified in Code
- **Server-Side Token Verification (`lib/auth/server.ts#L52`):** `adminAuth.verifyIdToken(token, true)` checks signature AND token revocation (`checkRevoked = true`).
- **Role Lookup Source (`lib/auth/server.ts#L58-L78`):** `role` is ALWAYS loaded from MongoDB `users` by `decoded.uid` — never trusted from request body/headers.
- **Role Preservation on Login (`app/api/auth/session/route.ts#L91-L114`):** Existing users never have their `role` overwritten during login; brand new users always initialize as `role: "customer"`.
- **Self-Demotion Guard (`app/api/admin/users/[id]/route.ts#L26-L32`):** Admins cannot remove their own `admin` role.
- **Security Headers (`next.config.ts#L14-L30`, verified live via response headers):**
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups` (compatible with Firebase Google popup)
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), geolocation=(), microphone=(self)` (microphone enabled only for self, matching Web Speech API)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (Vercel edge)

---

## 3. Classified Security & Auth Findings

| ID | Severity | Finding | Evidence / File & Line | Impact & Next Action |
|---|---|---|---|---|
| **SEC-01** | **CRITICAL** | **Live Production Auth & API Routes Fail with HTTP 500** | `https://kaushalasetu.vercel.app/api/health`, `/api/auth/session`, `/api/admin/stats`, etc. return HTTP `500` `Content-Length: 0`. | Authentication, session sync, and all protected endpoints are non-functional on the live deployed URL. Inspect Vercel Runtime Logs & redeploy verified commit. |
| **SEC-02** | **HIGH** | **Unauthenticated Upload Path for Guest Inquiries vs Missing Guest Abuse Guard** | `app/enquiries/new/page.tsx#L223` restricts upload UI to signed-in users, which is safe, **however** `POST /api/enquiries` relies on an in-memory `Map` rate limiter (`lib/utils.ts#L47-L73`) that resets on serverless cold starts / horizontal instances and trusts spoofable `x-forwarded-for`. | On Vercel serverless, enquiry spam protection can be bypassed across cold invocations. Use durable Redis/KV rate limiting or Vercel WAF + CAPTCHA/honeypot if public unauthenticated posting continues. |
| **SEC-03** | **HIGH** | **Coordinator Access Scope Too Broad on Heritage Records** | `app/api/heritage/[id]/route.ts#L58-L65,L104-L110`: ANY `coordinator` can view and `PATCH` ANY private/sensitive heritage record (not limited to records of artisans in `managedByCoordinatorId`, unlike `GET /api/heritage?scope=manage` at `app/api/heritage/route.ts#L49-L59`). | Horizontal privilege overreach between coordinators if multiple coordinators exist. Scope `PATCH /api/heritage/[id]` and private `GET` for coordinators to `createdBy` or assigned `managedByCoordinatorId` artisans. |
| **SEC-04** | **HIGH** | **`POST /api/artisans` Self-Upgrades Any Authenticated `customer` & Missing `/dashboard/artisan` UI Role Guard** | `app/api/artisans/route.ts#L124,L275-L277` accepts any logged-in user; `app/dashboard/artisan/page.tsx#L364` lacks a role check while `app/dashboard/customer/page.tsx#L125-L127` links directly to `/dashboard/artisan`. | Customers browsing their dashboard can accidentally enter `/dashboard/artisan` and convert their account into a pending `artisan`. Restrict `/dashboard/artisan` UI to artisans/coordinators/admins and keep onboarding conversion deliberate. |
| **SEC-05** | **MEDIUM** | **`coordinator` Editing Artisan Profile via `targetArtisanId` Can Clear Own Profile or Lack Validation Guards; `POST /api/artisans` Returns Unsanitized Profile Fields (`contactPreferences`)** | `app/api/artisans/route.ts#L108-L112` & `app/api/artisans/[id]/route.ts#L81-L86` return the full `ArtisanDoc` including `contactPreferences.phone` and `whatsapp` on public GETs, even when `preferredMethod === "platform"`. | Exposes artisan personal phone/WhatsApp numbers publicly in JSON even if platform-only contact is preferred. Filter phone/whatsapp when `preferredMethod === "platform"`. |
| **SEC-06** | **MEDIUM** | **`POST /api/products` & `DELETE /api/products/[id]` Allow Pending Artisans & Fail for Coordinators/Admins Without Artisan Doc** | `app/api/products/route.ts#L56,L70-L77` allows `artisan` without checking `approvalStatus === "approved"` (unlike `POST /api/orders`), and looks up `artisans.findOne({ userId: auth.user._id })` for coordinators/admins too. | Pending artisans can publish products (`GET /api/artisans/[id]` only blocks if artisan profile itself isn't public+approved, which hides them until approved, though `GET /api/products` has NO check on artisan `approvalStatus` at `app/api/products/route.ts#L20`!). Wait: `GET /api/products?artisanId=...` returns active products even for unapproved artisans! |
| **SEC-07** | **MEDIUM** | **Sign-Up Email Flow Race (`onAuthStateChanged` vs `updateProfile`) & Error Swallowing** | `components/providers/auth-provider.tsx#L85-L105,L157-L165`: `syncWithBackend` silently catches failures; during `signUpWithEmail`, `onAuthStateChanged` triggers before `updateProfile` sets `displayName` (mitigated afterward by explicit registration POSTs). | Can leave temporary "KaushalaSetu User" displayName if user aborts step 2, or fail silently if `/api/auth/session` returns 500/503. |
| **SEC-08** | **MEDIUM** | **4 High-Severity Transitive CVEs in `firebase` Production Dependency** | `npm audit --omit=dev` flagged 4 `high` issues via `@grpc/grpc-js` -> `@firebase/firestore` -> `firebase@^13.4.0`. | Low practical exploitability since Firestore is unused, but adds attack surface and noisy audit alerts. |
| **SEC-09** | **LOW** | **Legacy Unused `/api/upload/sign` Omits `"products"` Folder & Uses No Extension/Content-Type Enforcement on Cloudinary Side** | `app/api/upload/sign/route.ts#L11` allows `["artisans", "profiles", "portfolios", "heritage", "enquiries"]`, omitting `"products"` and not pinning `allowed_formats` in signature params. | Currently unused by frontend; remove or harden with `allowed_formats` if client-direct upload is adopted. |
| **SEC-10** | **LOW / INFO** | **No Next.js `middleware.ts` / `proxy.ts` or CSRF Header Check; CSP Header Absent** | Absence of `middleware.ts` / `proxy.ts` and `Content-Security-Policy` in `next.config.ts`. | Auth uses Bearer header tokens (immune to cookie-based CSRF), while adding CSP improves XSS defense-in-depth. |
