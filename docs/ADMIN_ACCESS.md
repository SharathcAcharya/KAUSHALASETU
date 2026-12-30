# KaushalaSetu — Admin Access, Role Model & Security Guide

This document explains how administrator accounts are authenticated, verified, provisioned, and protected in **KaushalaSetu (ಕೌಶಲಸೇತು)**.

---

## 1. Authentication & Authorization Model

KaushalaSetu uses a **two-layer authentication + authorization model**:

1. **Identity Proof (Firebase Authentication):**
   - Users sign in on `/login` using **Google Sign-In** or **Email/Password** via Firebase Authentication.
   - Protected frontend actions attach a fresh Firebase ID Token (`Authorization: Bearer <idToken>`).
2. **Role & Account Resolution (MongoDB `users` collection via `lib/auth/server.ts`):**
   - On every protected request, `verifyRequestAuth(req, allowedRoles)` / `requireRole(req, ["admin"])` verifies the Firebase ID token server-side with `getFirebaseAdminAuth().verifyIdToken(token, true)` (checking revocation).
   - It looks up the MongoDB `users` document by `firebaseUid` (`decoded.uid`) and checks:
     - Record exists (`401 USER_NOT_FOUND` otherwise)
     - `isActive === true` (`403 ACCOUNT_DISABLED` otherwise)
     - `user.role` is included in `allowedRoles` (`403 FORBIDDEN` otherwise).

### Role Definitions
- `customer`: Standard customer / retailer role (assigned automatically on first login in `POST /api/auth/session`).
- `artisan`: Traditional artisan / craftsperson account (upgraded only through artisan onboarding or admin action).
- `coordinator`: Managed onboarding / heritage field coordinator (assigned only by an existing admin via `PATCH /api/admin/users/[id]`).
- `admin`: Full platform administrator with access to `/dashboard/admin`, `/api/admin/stats`, `/api/admin/users/[id]`, `/api/admin/seed`, artisan approvals, and heritage approvals.

---

## 2. Security Guarantees

- **No hardcoded credentials or backdoors:** There are no hardcoded admin emails, UIDs, or default passwords in client bundles or API routes.
- **Public signup never grants elevated roles:** `POST /api/auth/session` always creates new user records with `role: "customer"` and never overwrites an existing user's `role` during login (`app/api/auth/session/route.ts`).
- **Fail-closed initialization:** If Firebase Admin SDK fails to initialize on the server, `verifyRequestAuth` and `/api/auth/session` return HTTP `503` with a structured error code (`SERVICE_UNCONFIGURED`, `FIREBASE_ADMIN_UNCONFIGURED`, `FIREBASE_ADMIN_MODULE_LOAD_FAILED`, `FIREBASE_ADMIN_PRIVATE_KEY_INVALID`, `FIREBASE_ADMIN_INIT_FAILED`) rather than silently succeeding or misleadingly blaming the user with `401`.
- **RBAC enforcement:** All admin endpoints (`GET /api/admin/stats`, `PATCH /api/admin/users/[id]`, `POST /api/admin/seed`) enforce `verifyRequestAuth(req, ["admin"])` on the server. UI route `/dashboard/admin` also verifies `appUser?.role === "admin"` on the client before loading admin state and redirects unauthenticated visitors to `/login`.

---

## 3. How an Authorized Admin Signs In

1. Navigate to `/login` (on local or deployed domain, e.g., `https://kaushalasetu.vercel.app/login`).
2. Sign in with the authorized Google account (or Firebase Email/Password account) whose MongoDB `users` record has `role: "admin"` and `isActive: true`.
3. Wait for `/api/auth/session` to synchronize and resolve `role: "admin"`.
4. Navigate to or get redirected to `/dashboard/admin`.

---

## 4. Safe Admin Provisioning (First-Time Setup or Recovery)

### Method A — Via an Existing Admin (Recommended)
1. Have the target administrator sign in once via `/login` using their Google account so Firebase Auth creates their UID and `/api/auth/session` creates their MongoDB `users` record (`role: "customer"`).
2. An existing administrator opens `/dashboard/admin`, locates the user in the Users table, and changes their role to `admin` (which calls `PATCH /api/admin/users/[id]`).
3. The target user reloads the page or clicks refresh to pick up the updated `admin` role from `GET /api/auth/session`.

### Method B — Direct Secure Database Promotion (Bootstrap Only)
If no active admin exists yet in the environment:
1. Have the founder/owner sign in once via `/login` using their Google account so their real `firebaseUid` is persisted safely in MongoDB `users`.
2. In **MongoDB Atlas UI / Compass / `mongosh`** (never from client code), locate their document by `email` / `firebaseUid` in the `users` collection and update:
   ```js
   { role: "admin", isActive: true }
   ```
3. Confirm in `/api/health` that `firebaseAdmin.initialized === true`, `firebaseAdmin.projectIdConsistent === true`, and `database.connected === true`.
4. Reload `/login` or open `/dashboard/admin`.

---

## 5. Production Environment Requirements

### Server Environment Variables
- `MONGODB_URI`
- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY` (valid PEM key; `lib/auth/firebase-admin.ts` handles escaped `\n`, quotes, and service-account JSON formatting)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### Client Public Environment Variables
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (must match `FIREBASE_ADMIN_PROJECT_ID`)
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### Firebase Console Requirements
- Every deployment domain (`localhost`, `kaushalasetu.vercel.app`, and any preview/custom domain used for login) must be listed under **Firebase Console -> Authentication -> Settings -> Authorized domains**.

---

## 6. Troubleshooting Admin Login Issues

| Symptom | Likely Cause | Diagnostic / Resolution |
|---|---|---|
| `/api/auth/session` returns `503` | Firebase Admin env var missing/malformed or MongoDB connection issue | Check `GET /api/health` -> inspect `firebaseAdmin.errorCode` and `database.connected` without printing secrets. |
| Google popup closes immediately or fails on custom domain | Domain missing from Firebase Authorized Domains | Add domain in Firebase Authentication -> Settings -> Authorized domains. |
| Logged in cleanly, routed to `/dashboard/customer` instead of `/dashboard/admin` | MongoDB `users` record for that `firebaseUid` has `role: "customer"` (or duplicate record with different UID) | Inspect MongoDB `users` by `email` / `firebaseUid` and verify exact `role: "admin"` and `isActive: true`. |
| `403 PERMISSION_DENIED` on `/dashboard/admin` | Signed into a non-admin Google/Email account | Sign out and sign in with the authorized admin account. |
| Browser console logs COOP `window.closed` warning during Google popup | Browser Cross-Origin-Opener-Policy isolation during OAuth popup polling | Check `next.config.*` `Cross-Origin-Opener-Policy` (`same-origin-allow-popups`) and ensure session sync still succeeds (`200`/`201`). |
