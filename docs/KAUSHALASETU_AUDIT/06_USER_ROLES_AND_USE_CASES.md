# 06 — User Roles and Use Cases

## 1. Role Permission Matrix (Server vs Client Enforcement)

Roles defined in `lib/db/collections.ts#L5`: `customer` (with `accountType: "customer" | "retailer"`), `artisan`, `coordinator`, `admin`.

| Capability | Unauthenticated Guest | Customer / Retailer | Artisan (Pending) | Artisan (Approved) | Coordinator | Admin |
|---|---|---|---|---|---|---|
| Browse Homepage, Journeys, Public Artisans & Public Heritage | Allowed | Allowed | Allowed | Allowed | Allowed | Allowed |
| Submit Public Enquiry (`POST /api/enquiries`) | Allowed (10/min rate limit, no image UI) | Allowed (links `customerId`) | Allowed | Allowed | Allowed | Allowed |
| Bookmark Artisans (`POST /api/artisans/[id]/save`) | Blocked (`401`) | Allowed | Allowed | Allowed | Allowed | Allowed |
| Edit Own Customer Profile (`POST /api/auth/register/customer`) | Blocked (`401`) | Allowed | Allowed | Allowed | Allowed | Allowed |
| Create/Edit Own Artisan Profile (`POST /api/artisans`) | Blocked (`401`) | Allowed (self-upgrades `customer` -> `artisan`) | Allowed | Allowed | Allowed (own or assigned) | Allowed (all) |
| Upload Public/Profile/Portfolio/Enquiry Images (`POST /api/upload`) | Blocked (`401`) | Allowed | Allowed | Allowed | Allowed | Allowed |
| Upload `products` / `heritage` Images (`POST /api/upload`) | Blocked (`401`) | Blocked (`403`) | Allowed | Allowed | Allowed | Allowed |
| Create/Delete Own Products (`POST /api/products`, `DELETE`) | Blocked (`401`) | Blocked (`403`) | Allowed (API allows pending artisan!) | Allowed | Allowed (requires own artisan doc) | Allowed (requires own artisan doc) |
| Create Heritage Record (`POST /api/heritage`) | Blocked (`401`) | Blocked (`403`) | Allowed (forced `private`) | Allowed (`draft` or `pending_review`) | Allowed | Allowed (can direct-approve) |
| Mark Heritage Redacted / Request Public Review (`PATCH /api/heritage/[id]`) | Blocked (`401`) | Blocked (`403`) | Owner only (cannot approve) | Owner only (cannot approve) | Allowed on any record! (cannot approve) | Full (`approved` + `public` + `archive`) |
| Create Confirmed Orders (`POST /api/orders`) | Blocked (`401`) | Blocked (`403`) | Blocked (`403 ARTISAN_NOT_APPROVED`) | Allowed (own) | Allowed (assigned artisans) | Allowed (all) |
| Update Enquiry / Order Status (`PATCH /api/enquiries/[id]`, `PATCH /api/orders/[id]`) | Blocked (`401`) | Blocked (`403`) | Own artisan only | Own artisan only | Assigned artisans only | Allowed (all) |
| View All Users/Artisans, Change Roles, Approve Artisans, Seed Data (`/api/admin/*`, `PATCH /api/artisans/[id]`) | Blocked (`401`) | Blocked (`403`) | Blocked (`403`) | Blocked (`403`) | Blocked (`403`) | Allowed (`admin` only; self-demotion blocked) |

---

## 2. Detailed Use Cases by Role

1. **UC-01 — Public Craft Discovery & Artisan Search:** Visitor opens `/` in Kannada, switches optionally to English/Tulu, inspects Goldsmith & Woodcraft journeys, searches `/artisans?q=...` or filters by category/district/service, opens `/artisans/[id]` to inspect skills, lightbox photos, products, and public heritage.
2. **UC-02 — Customer / Retailer Onboarding (`app/register/customer/page.tsx`):** Selects `customer` or `retailer`, authenticates via Google Popup or Email/Password, saves `displayName`, `phone`, `location`, `preferredLanguage` via `POST /api/auth/register/customer`, and lands on `/dashboard/customer`.
3. **UC-03 — Artisan Onboarding & Voice Profile Entry (`app/register/artisan/page.tsx`):** Uses `SmartVoiceAssistant` (`kn-IN` / `en-IN`) or manual entry for craft categories, services, skills, experience, bio, optional Cloudinary profile & portfolio photos (once authenticated), creating a `pending` artisan profile and upgrading `users.role` from `customer` to `artisan`.
4. **UC-04 — Customer Enquiry & Voice Description (`app/enquiries/new/page.tsx`):** Selects target artisan, speaks or types requirement in Kannada/English (`KannadaVoiceInput`), optionally attaches a reference image (if logged in), submits enquiry, receives tracking reference `KS-ENQ-XXXXX`.
5. **UC-05 — Artisan Catalogue & Enquiry Triage (`app/dashboard/artisan/page.tsx`):** Approved/pending artisan edits profile, adds products (with voice drafting & multi-image upload), updates enquiry status (`new` -> `completed`/`cancelled`), appends internal notes. Approved artisans can create orders (`KS-ORD-YYYY-XXXX`), though missing `customerId` linkage breaks customer order visibility.
6. **UC-06 — Coordinator Artisan Support (`app/dashboard/coordinator/page.tsx`):** Views assigned artisans (`managedByCoordinatorId`), monitors digitised heritage count, assists with enquiries and internal notes. *Note:* Coordinator cannot assign themselves or edit assigned artisans cleanly without `targetArtisanId` UI in `/dashboard/coordinator`.
7. **UC-07 — Admin Governance & Archive Curation (`app/dashboard/admin/page.tsx`):** Searches users/artisans, promotes users to `coordinator`/`artisan`, approves/rejects artisan applications, assigns coordinators, reviews `pending_review` heritage records on `/heritage/[id]` (marking sensitive info redacted before public approval), and toggles demo seed data.
