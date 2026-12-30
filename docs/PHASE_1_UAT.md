# KaushalaSetu — Phase 1 Production Foundation UAT Checklist

This manual User Acceptance Testing (UAT) script verifies every core workflow after deployment. Run these cases against a staging URL or non-destructive test accounts before onboarding pilot goldsmiths in Coastal Karnataka.

**Do NOT use destructive operations on live artisan or customer records.**

---

## UAT Matrix (Test Cases A – N)

### Test A — Kannada-First Homepage & Deterministic Hydration
- **Preconditions:** Clear cookies / `localStorage` for the test browser context.
- **Steps:**
  1. Open `/`.
  2. Inspect browser console for React hydration warnings (`hydration`, `did not match`).
  3. Confirm primary navigation, hero headline, Craft Discovery, and Heritage Vault CTA render in Kannada (`kn`) by default.
  4. Verify initial viewport height shows the complete Hero without horizontal strip bleed-through from the next section.
- **Expected:** Zero hydration mismatches; zero uncaught console errors; Kannada default locale active.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test B — Language Switcher & Persistence (`kn` / `en` / `tcy`)
- **Preconditions:** On `/`.
- **Steps:**
  1. Switch language from Kannada (`kn`) to English (`en`) via the Navbar language selector.
  2. Navigate to `/artisans`, `/heritage`, and `/enquiries/new`, then reload the page (`F5`).
  3. Switch to Tulu (`tcy`) and confirm graceful fallback without raw key names.
  4. Switch back to Kannada (`kn`).
- **Expected:** Selected language persists in `localStorage` across routes and reloads; no raw translation keys appear.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test C — Google Authentication & Role Routing
- **Preconditions:** Google test account registered in Firebase Auth and synced to MongoDB.
- **Steps:**
  1. Open `/login` and click Google Sign-In.
  2. Observe `/api/auth/session` response (`200` / `201`) in DevTools Network tab.
  3. Verify redirect to the role-matched dashboard (`/dashboard/customer`, `/dashboard/artisan`, `/dashboard/coordinator`, or `/dashboard/admin`).
- **Expected:** No 503 or unexpected 401 on `/api/auth/session`; session persists across refresh; non-admin accounts receive 403 if visiting `/api/admin/stats`.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test D — Email/Password Customer Registration & Role Preservation
- **Preconditions:** Test email not yet in Firebase/MongoDB.
- **Steps:**
  1. Open `/register` -> choose **Customer / Retailer** (`/register/customer`).
  2. Register with Email + Password, phone, location, and preferred language.
  3. Log out and log back in via `/login`.
- **Expected:** MongoDB `users` record created with `role: "customer"` and `registrationCompleted: true`; role is preserved across subsequent logins; duplicate records are not created.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test E — Artisan Registration, Voice-Assisted Kannada Onboarding & Preview
- **Preconditions:** Logged in as a newly registered Email/Password or Google test user on `/register/artisan`.
- **Steps:**
  1. Test Kannada/English voice-assisted onboarding (where Web Speech API is supported by Chrome/Edge) or paste sample transcript; review extracted fields (`name`, `location`, `yearsExperience`, `specializations`).
  2. Check manual editing of all fields before submission.
  3. Upload a valid profile photo and at least one portfolio image (JPEG/PNG/WebP <= 5 MB).
  4. Confirm the **Profile Preview** card updates dynamically.
  5. Confirm the **Public Profile & Photo Consent** checkbox is required before submission.
  6. Submit the artisan registration form.
- **Expected:** Profile submits cleanly, images upload via Cloudinary (`POST /api/upload` returns `200` with `https://` URLs — both Email/Password and Google accounts allowed), artisan created with `approvalStatus: "pending"`, and redirect lands on `/dashboard/artisan`.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test F — Authenticated Image Upload Security & Validation
- **Preconditions:** Active artisan account and an unauthenticated browser context (`curl` / Incognito).
- **Steps:**
  1. Attempt `POST /api/upload` without an `Authorization: Bearer <token>` header.
  2. Attempt uploading an invalid MIME file (e.g., `.txt` renamed or SVG) or file > 5 MB while authenticated.
  3. Upload a valid JPEG/PNG to Artisan Profile, Portfolio, and Catalogue Product forms.
  4. Refresh dashboard and log out / log back in.
- **Expected:** Unauthenticated `POST /api/upload` returns `401`; invalid file type/size returns `400`; valid images return `200` and persist in MongoDB + Cloudinary after refresh and re-login.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test G — Pending Artisan State & Admin Approval Flow
- **Preconditions:** Newly created artisan (`approvalStatus: "pending"`) and Admin account (`sharathacharya363@gmail.com` or authorized admin).
- **Steps:**
  1. Log in as the pending artisan and open `/dashboard/artisan`. Verify visible **Pending Approval** notice and that restricted visibility is communicated.
  2. Check `/artisans` as an unauthenticated visitor — confirm unapproved artisan does not appear publicly yet.
  3. Log in as Admin (`/dashboard/admin`) and approve the test artisan (`approvalStatus: "approved"`, `visibility: "public"`).
  4. Refresh `/artisans` as an unauthenticated visitor.
- **Expected:** Pending notice renders accurately; approved + public artisan now appears in `/artisans` and `/artisans/[id]`.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test H — Direct Customer Enquiry, Consent & Duplicate Guard
- **Preconditions:** At least one approved public artisan (`A`).
- **Steps:**
  1. Open `/artisans/[id]` for artisan `A` and click **Send Enquiry** (`/enquiries/new?artisanId=<id>`).
  2. If logged in as a Customer, verify Name / Phone / Location pre-fill automatically once auth loads.
  3. Confirm submit is blocked until the direct-contact consent checkbox is checked.
  4. Submit an enquiry -> verify `201` success confirmation.
  5. Immediately re-submit the exact same enquiry (`artisanId` + `contactDetails`) within 10 minutes.
  6. Log in as Artisan `A` -> open `/dashboard/artisan` -> inspect Enquiries tab and Notification Bell; update status and add a note.
- **Expected:** First submission returns `201` and creates enquiry + artisan notification; duplicate within 10 minutes returns `409 DUPLICATE_ENQUIRY` with translated warning (`t.enquiries.duplicateError`); artisan sees the enquiry and updates its status without errors.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test I — Artisan Catalogue CRUD & Ownership Enforcement
- **Preconditions:** Artisan `A` (owner) and Artisan `B` (different account).
- **Steps:**
  1. Artisan `A` creates a product (e.g., *Mallige Sara* / *Karimani*) in `/dashboard/artisan` with a Cloudinary photo.
  2. Artisan `A` opens `/artisans/[id]` and verifies the product appears in the catalogue.
  3. Using DevTools or test script, verify Artisan `B` gets `403 FORBIDDEN` when attempting `PATCH` or `DELETE` on Artisan `A`'s product ID.
  4. Artisan `A` updates/deletes the test product and confirms dashboard list updates and errors (if forced offline) display in the UI banner.
- **Expected:** Owner CRUD works; cross-artisan edits/deletes fail with `403`.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test J — Artisan Privacy & Direct Contact Controls
- **Preconditions:** Artisan `A` sets contact preference to `platform` (vs `phone` / `whatsapp`).
- **Steps:**
  1. Open `/artisans/[id]` and inspect `GET /api/artisans/[id]` payload as an anonymous visitor.
  2. Toggle preference back to `whatsapp` or `call` if needed for testing.
- **Expected:** When `preferredMethod === "platform"`, `phone` and `whatsapp` are redacted from unauthenticated/non-owner API responses (`sanitizeArtisanForViewer`).
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test K — Digital Heritage Vault Privacy & Cultural Consent Guidance
- **Preconditions:** Authenticated artisan / coordinator / admin.
- **Steps:**
  1. Open `/heritage` -> verify cultural consent guidance (`t.heritage.consentGuide`) and archive confidentiality controls are visible.
  2. Create a heritage archive entry marked `visibility: "private"` or `containsSensitiveInfo: true`.
  3. Open `/heritage` and `GET /api/heritage` while logged out.
  4. Log in as creator / coordinator / admin and inspect `/heritage/[id]`.
- **Expected:** Private/restricted entries never appear in public `/heritage` listings or `GET /api/heritage/[id]` for unauthorized visitors (`403`); creator and admin can view authorized entries.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test L — Admin Dashboard Search, Approval, Role Management & Security
- **Preconditions:** Authorized admin account logged in at `/dashboard/admin`. Non-admin customer/artisan account available.
- **Steps:**
  1. Open `/dashboard/admin` while logged in as Customer -> confirm access blocked / redirected away and `GET /api/admin/stats` returns `403`.
  2. Log in as Admin -> verify stats, users table, artisan approvals, pending heritage list, and coordinator assignment load cleanly.
  3. Search users/artisans via the search box.
- **Expected:** Strict `401`/`403` protection on non-admin users; live MongoDB records load accurately for admin.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test M — Global Error Boundary, Health Check & PWA Basics
- **Preconditions:** Production server running (`npm run start`) or deployed URL.
- **Steps:**
  1. Request `GET /api/health` -> verify `ok: true`, `database.connected: true`, `firebaseAdmin.initialized: true`, `cloudinary.configured: true`, and zero leaked secrets.
  2. Visit `/manifest.webmanifest` and `/sw.js` -> verify valid responses.
  3. Verify `app/error.tsx` compiles and provides recovery actions in Kannada/English.
- **Expected:** All infrastructure checks green; manifest and service worker served cleanly.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________

### Test N — Mobile Viewport Responsiveness (320px / 375px / 768px / 1280px)
- **Preconditions:** Browser DevTools Device Toolbar at `320x568`, `375x812`, `768x1024`, `1280x800`.
- **Steps:**
  1. Inspect `/`, `/artisans`, `/register/artisan`, `/enquiries/new`, and `/dashboard/artisan` at each viewport width.
  2. Check for horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), legible Kannada text wrapping, accessible button tap targets, and usable mobile menu drawer.
- **Expected:** Zero horizontal scrollbars; clean mobile drawer; readable Kannada typography at all sizes.
- **Status:** `[ ] PASS` / `[ ] FAIL` — Notes: _______________________
