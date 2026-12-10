# KaushalaSetu — Authentication, Registration & Role-Based Access Flow

**Updated:** 2026-12-09  
**System:** Single Firebase Google Authentication + MongoDB Atlas User & Artisan Records + Server-Side RBAC

---

## 1. Single Authentication & Separate Registration Architecture

KaushalaSetu uses **one unified Firebase Google Sign-In system** (`lib/auth/firebase-client.ts`, `lib/auth/firebase-admin.ts`, `POST /api/auth/session`) with two distinct registration paths:

1. **Registration Choice (`/register`)**:
   - Presents **Register as a Customer** (`/register/customer`) and **Register as an Artisan** (`/register/artisan`), plus a link to `/login` for returning users.
2. **Customer Registration (`/register/customer`)**:
   - Step 1: Verify identity via Google Sign-In.
   - Step 2: Submit Name, Phone, Location, and Preferred Language (`kn` / `en` / `tcy`) to `POST /api/auth/register/customer`.
   - Creates/updates the MongoDB `users` document with `role: "customer"` and `registrationCompleted: true`, then redirects to `/dashboard/customer`.
3. **Artisan Registration & Onboarding (`/register/artisan`)**:
   - Step 1: Verify identity via Google Sign-In.
   - Step 2: Submit Personal & Contact info (Phone/WhatsApp), Location & District, Craft Categories, Specialisations/Skills, Years of Experience, Services Offered, Bio, and Cloudinary Portfolio Photos to `POST /api/artisans`.
   - Creates the `artisans` profile with `approvalStatus: "pending"` (unless created by an admin) and safely upgrades `customer -> artisan` on the `users` document, then redirects to `/dashboard/artisan`.
4. **Common Login (`/login`)**:
   - Uses the same Firebase Google Sign-In.
   - `POST /api/auth/session` looks up `firebaseUid` in MongoDB:
     - **Existing user**: Never creates a duplicate record and **never overwrites** the user's existing `role` (`customer`, `artisan`, `coordinator`, or `admin`).
     - **Incomplete artisan onboarding**: If `role === "artisan"` and no `artisans` profile exists, `/login` and `/dashboard` redirect the user to `/register/artisan` instead of showing an empty dashboard.
     - **Complete users**: Redirected automatically to `/dashboard/customer`, `/dashboard/artisan`, `/dashboard/coordinator`, or `/dashboard/admin`.

---

## 2. Pending Artisan Approval & Server-Side Restrictions

When an artisan's `approvalStatus` is `"pending"` (or `"rejected"`):
- **Artisan Dashboard (`/dashboard/artisan`)**: Displays a clear status banner explaining that public listing, confirmed order creation, and public Heritage Vault publishing are restricted until administrator approval.
- **Public Discovery (`GET /api/artisans`)**: Only returns profiles with `visibility: "public"` AND `approvalStatus: "approved"`.
- **Confirmed Orders (`POST /api/orders`)**: Server blocks artisans with `approvalStatus !== "approved"` (`403 ARTISAN_NOT_APPROVED`).
- **Digital Heritage Vault (`POST /api/heritage`)**: Server forces records created by unapproved artisans to `visibility: "private"` and `approvalStatus: "draft"`.

---

## 3. Server-Side RBAC & Anti-Escalation Rules
- Every protected API route verifies the `Authorization: Bearer <Firebase ID Token>` header via `verifyRequestAuth(req, allowedRoles)` in `lib/auth/server.ts` using Firebase Admin `verifyIdToken(token, true)`.
- Frontend-supplied `role` or `userId` values are **never** trusted.
- Public registration can never assign `"coordinator"` or `"admin"` roles. Only an authenticated `"admin"` can assign `"coordinator"` or `"admin"` via `PATCH /api/admin/users/[id]`.
