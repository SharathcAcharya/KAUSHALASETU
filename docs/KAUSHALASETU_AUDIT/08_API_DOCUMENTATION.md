# 08 — Complete API Documentation & Live vs Local Verification

All `18` Route Handler files under `app/api/` return a uniform envelope (`lib/utils.ts#L9-L44`):
- Success: `{ ok: true, data: T }`
- Error: `{ ok: false, error: { code: string, message: string, details?: unknown } }`

---

## 1. Endpoint Inventory Table

| Method & Endpoint | Auth / Role | Purpose | Local Build Verification | Live Vercel (`kaushalasetu.vercel.app`) | Source |
|---|---|---|---|---|---|
| `GET /api/health` | Public | DB ping + service env booleans | **HTTP 200** (`database.connected: true`, `firebaseAdmin.configured: true`, `cloudinary.configured: true`) | **HTTP 500** (`Content-Length: 0`) | `app/api/health/route.ts` |
| `GET /api/categories` | Public | Active craft categories | **HTTP 200** (`5` categories, `isFallback: false`) | **HTTP 200** (`5` categories, `isFallback: false`) | `app/api/categories/route.ts` |
| `GET /api/artisans` | Public (`?mine=true`: Auth) | Search/filter public approved artisans or user's own | **HTTP 200** (returns MongoDB artisans locally) | **HTTP 500** (`Content-Length: 0`) | `app/api/artisans/route.ts#L10-L120` |
| `POST /api/artisans` | Auth (any valid user) | Create/update artisan profile; upgrades `customer` -> `artisan` | Code inspected (`verifyRequestAuth` + Zod) | Not executed (avoid mutating prod) | `app/api/artisans/route.ts#L122-L297` |
| `GET /api/artisans/[id]` | Public (if approved+public); else Owner/Coord/Admin | Artisan detail, active products, public heritage | **HTTP 400** on `invalid-id` locally | **HTTP 500** on `invalid-id` (`Content-Length: 0`) | `app/api/artisans/[id]/route.ts#L15-L101` |
| `PATCH /api/artisans/[id]` | `admin` | Approve/reject artisan & assign coordinator | Code inspected (`verifyRequestAuth(req, ["admin"])`) | Not executed | `app/api/artisans/[id]/route.ts#L103-L151` |
| `POST /api/artisans/[id]/save` | Auth | Toggle bookmark in `users.savedArtisanIds` | Code inspected | Not executed | `app/api/artisans/[id]/save/route.ts` |
| `GET /api/auth/session` | Auth | Fetch current `AppUser` snapshot | Code inspected | **HTTP 500** (`Content-Length: 0`) | `app/api/auth/session/route.ts#L45-L55` |
| `POST /api/auth/session` | Valid Firebase ID Token | Verify token, upsert `users` (never overwrites role), check artisan onboarding | Code inspected | Not executed | `app/api/auth/session/route.ts#L57-L131` |
| `POST /api/auth/register/customer` | Auth | Save customer/retailer registration fields & mark `registrationCompleted` | Code inspected | Not executed | `app/api/auth/register/customer/route.ts` |
| `GET /api/heritage` | Public (`scope=manage`: Artisan/Coord/Admin) | List approved non-sensitive non-archived heritage or managed scope | **HTTP 200** locally (`KS-HER-002`) | **HTTP 500** (`Content-Length: 0`) | `app/api/heritage/route.ts#L14-L111` |
| `POST /api/heritage` | `artisan`, `coordinator`, `admin` | Create heritage record with forced privacy defaults | Code inspected | Not executed | `app/api/heritage/route.ts#L113-L204` |
| `GET /api/heritage/[id]` | Public if approved+safe; else Owner/Coord/Admin | Fetch heritage detail | Code inspected | Not executed | `app/api/heritage/[id]/route.ts#L21-L85` |
| `PATCH /api/heritage/[id]` | Owner, `coordinator`, `admin` | Edit metadata, toggle sensitive flag, request review, admin approve/archive | Code inspected | Not executed | `app/api/heritage/[id]/route.ts#L87-L176` |
| `GET /api/enquiries` | Auth (role-scoped) | List enquiries for customer / artisan / coordinator / admin | **HTTP 401** unauthenticated locally | **HTTP 500** (`Content-Length: 0`) | `app/api/enquiries/route.ts#L13-L56` |
| `POST /api/enquiries` | Public / Optional Auth | Submit customer enquiry (10/min IP rate limit, Zod validation) | **HTTP 400** on empty JSON `{}` locally | Not executed | `app/api/enquiries/route.ts#L58-L162` |
| `PATCH /api/enquiries/[id]` | Owner Artisan, Assigned Coord, `admin` | Update status or push internal note | Code inspected | Not executed | `app/api/enquiries/[id]/route.ts` |
| `GET /api/orders` | Auth (role-scoped) | List orders (`customer` filtered by `customerId`) | **HTTP 401** unauthenticated locally | **HTTP 500** (`Content-Length: 0`) | `app/api/orders/route.ts#L8-L49` |
| `POST /api/orders` | Approved Artisan, Assigned Coord, `admin` | Create confirmed order (`KS-ORD-YYYY-XXXX`) | Code inspected | Not executed | `app/api/orders/route.ts#L51-L142` |
| `PATCH /api/orders/[id]` | Owner Artisan, Assigned Coord, `admin` | Update order fields/status | Code inspected | Not executed | `app/api/orders/[id]/route.ts` |
| `GET /api/products` | Public (`?mine=true`: Artisan/Coord/Admin) | List active craft products | **HTTP 200** locally (`1` real product returned) | **HTTP 500** (`Content-Length: 0`) | `app/api/products/route.ts#L9-L52` |
| `POST /api/products` | `artisan`, `coordinator`, `admin` | Create product for caller's artisan profile | Code inspected | Not executed | `app/api/products/route.ts#L54-L112` |
| `DELETE /api/products/[id]` | Owner Artisan, `admin` | Soft delete (`isActive: false`) | Code inspected | Not executed | `app/api/products/[id]/route.ts` |
| `POST /api/upload` | Auth (folder RBAC for `products`/`heritage`) | Validate MIME + magic bytes + 5MB and stream to Cloudinary | **HTTP 401** unauthenticated locally | Not executed | `app/api/upload/route.ts` |
| `POST /api/upload/sign` | Auth (folder RBAC for `heritage`) | Generate Cloudinary upload signature (unused by UI) | Code inspected | Not executed | `app/api/upload/sign/route.ts` |
| `GET /api/admin/stats` | `admin` | Aggregate counts + paginated user/artisan/enquiry/product lists | **HTTP 401** unauthenticated locally | **HTTP 500** (`Content-Length: 0`) | `app/api/admin/stats/route.ts` |
| `PATCH /api/admin/users/[id]` | `admin` | Change user role (self-demotion blocked) | Code inspected | Not executed | `app/api/admin/users/[id]/route.ts` |
| `POST/DELETE /api/admin/seed` | `admin` | Seed or delete `isSample: true` records & categories | Code inspected | Not executed | `app/api/admin/seed/route.ts` |

---

## 2. Live Vercel vs Local Parity Diagnosis
Why did `https://kaushalasetu.vercel.app/` return HTTP `500` with `Content-Length: 0` even on `GET /api/health` (whose handler wraps errors in `try/catch` and returns `apiOk`) and `/api/artisans/invalid-id` (which returns `400` before touching DB/Firebase)?
- **Observation:** Every failing route imports `@/lib/auth/firebase-admin` or `@/lib/auth/server` (which statically imports `firebase-admin`), whereas the ONLY succeeding API route (`/api/categories`, HTTP `200` with MongoDB data) does NOT import `firebase-admin`.
- **Conclusion:** Vercel's deployed serverless functions for routes importing `firebase-admin` are crashing at function initialization/runtime (or the live deployment differs from commit `82ad922`, corroborated by the absence of Analytics/SpeedInsights tags in live `/` HTML). Exact Vercel stack trace is `NOT VERIFIED / EXTERNAL ACCESS REQUIRED` (requires Vercel project logs).
