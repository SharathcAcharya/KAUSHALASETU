# KaushalaSetu — Environment & Service Integration Audit

**Audit Date:** 2026-12-09  
**Security Note:** Secret values are **never** printed or stored in this report.

---

## 1. Environment Variable Status (`.env`)

| Variable Name | Status | Scope | Notes |
|---|---|---|---|
| `MONGODB_URI` | Configured | Server-only | `mongodb+srv://` Atlas URI; verified live connection (with DNS SRV fallback). |
| `MONGODB_DB` | Configured | Server-only | Database `kaushalasetu` verified. |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Configured | Client-safe | Firebase Web App API key. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Configured | Client-safe | Firebase Auth domain. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Configured | Client-safe | Firebase Project ID. |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Configured | Client-safe | Firebase Storage bucket. |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Configured | Client-safe | Firebase Sender ID. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Configured | Client-safe | Firebase App ID. |
| `NEXT_PUBLIC_FIREBASE_measurementId` | Configured (Optional) | Client-safe | Not required by KaushalaSetu auth. |
| `FIREBASE_ADMIN_PROJECT_ID` | Configured | Server-only | Verified with Firebase Admin SDK. |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Configured | Server-only | Service account email verified. |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Configured (Normalized) | Server-only | Stored without PEM header/footer in `.env`; `lib/auth/firebase-admin.ts` now normalizes PEM headers automatically. |
| `CLOUDINARY_CLOUD_NAME` | Configured | Server-only | Verified via `cloudinary.api.ping()`. |
| `CLOUDINARY_API_KEY` | Configured | Server-only (returned only in signed upload params) | Verified Programmable Media API key. |
| `CLOUDINARY_API_SECRET` | Configured | Server-only | Never exposed to client; used for HMAC-SHA1 upload signature. |
| `NEXT_PUBLIC_APP_URL` | Configured | Client-safe | Used for `metadataBase` and Open Graph URLs. |

---

## 2. Live Service Verification Results

### MongoDB Atlas (`kaushalasetu`)
- **Connectivity:** Verified (`db.command({ ping: 1 })` succeeded).
- **DNS Finding & Fix:** Local Windows DNS resolver returned `querySrv ECONNREFUSED` for `_mongodb._tcp`. Added automatic fallback to public DNS (`8.8.8.8`, `1.1.1.1`) in `lib/db/mongodb.ts` when `querySrv` fails.
- **Collections Observed:** `users`, `artisans`, `craftCategories`, `services`, `heritageDesigns`, `enquiries`, `reviews`, `notifications` (and `orders` indexed/created on first order write).

### Firebase Authentication & Admin SDK
- **Initialization & Verification:** Verified via `firebase-admin/auth` `listUsers(1)`.
- **Private Key Finding & Fix:** `.env` held the raw base64 private key body without `-----BEGIN PRIVATE KEY-----` / `-----END PRIVATE KEY-----` wrappers. Added `normalizePrivateKey()` in `lib/auth/firebase-admin.ts` so both wrapped and unwrapped keys parse reliably.

### Cloudinary
- **Connectivity & Key Type:** Verified via `cloudinary.api.ping()` (`status: ok`) and `cloudinary.utils.api_sign_request()` (`signatureGenerated: true`).
- **Security:** `CLOUDINARY_API_SECRET` remains strictly on the server inside `POST /api/upload/sign`.
- **Recommended Folders:** `kaushalasetu/profiles`, `kaushalasetu/portfolios`, `kaushalasetu/heritage`, `kaushalasetu/enquiries`, `kaushalasetu/artisans`.

---

## 3. Git & `.gitignore` Hygiene
- `.gitignore` includes `.env*`, excluding `.env`, `.env.local`, and all environment variants from Git.
- No service account JSON files are stored inside the repository.
