# 03 — Complete Application Architecture

## 1. High-Level Architectural Summary
- **Frontend:** Next.js 16.5.0 App Router Client Components (`"use client"` pages across all primary user-facing and dashboard routes) wrapped in `LanguageProvider` (`kn` default) and `AuthProvider` (`firebase/auth` + `/api/auth/session` sync) inside `app/layout.tsx`.
- **Backend:** Next.js Route Handlers (`app/api/**`) running in Node.js runtime (`serverExternalPackages: ["firebase-admin", "mongodb", "cloudinary"]` in `next.config.ts#L5`).
- **Auth & RBAC:** Firebase Authentication handles Google Popup and Email/Password identity on the client; API routes call `verifyRequestAuth(req, allowedRoles)` (`lib/auth/server.ts#L32-L85`) which verifies the `Authorization: Bearer <idToken>` with `firebase-admin` (`verifyIdToken(token, true)` with revocation check), loads `users` doc from MongoDB by `firebaseUid`, checks `isActive`, and enforces `user.role`.
- **Persistence:** MongoDB Atlas (`kaushalasetu` database) accessed via singleton client promise (`lib/db/mongodb.ts#L4-L48`) with DNS `8.8.8.8` / `1.1.1.1` fallback for SRV lookup failures (`#L21-L28`).
- **Media Storage:** Server-proxied multipart uploads (`POST /api/upload` -> `cloudinary.uploader.upload_stream` into `kaushalasetu/{folder}/{userId}`) using MIME + magic-byte validation (`JPEG`, `PNG`, `WebP`, <= 5 MB). `/api/upload/sign` exists for direct signed uploads but is unused by `CloudinaryImageUpload`.
- **Hosting & Telemetry:** Configured for Vercel (`kaushalasetu.vercel.app`) with `@vercel/analytics` and `@vercel/speed-insights`. *(Note: live Vercel deployment currently returns HTTP 500 on 9 probed API routes importing `firebase-admin`, while `/api/categories` succeeds.)*

---

## 2. Mermaid Architecture Diagrams

### A. High-Level System Architecture

```mermaid
flowchart LR
  User["Browser / PWA Client (Mobile & Desktop)"]
  SW["Service Worker (public/sw.js)"]
  NextUI["Next.js 16 App Router Pages (Client Components)"]
  NextAPI["Next.js Route Handlers (/api/*)"]
  FBClient["Firebase Auth Client SDK"]
  FBAdmin["Firebase Admin SDK (verifyIdToken)"]
  Mongo["MongoDB Atlas (kaushalasetu DB, 10 Collections)"]
  Cloud["Cloudinary Media API"]
  VercelMon["Vercel Analytics & Speed Insights"]

  User --> SW
  User --> NextUI
  User --> FBClient
  NextUI -->|"HTTPS + Bearer ID Token"| NextAPI
  NextUI --> VercelMon
  NextAPI --> FBAdmin
  NextAPI --> Mongo
  NextAPI -->|"upload_stream (Server Secret)"| Cloud
```

### B. User Authentication & Authorization Flow

```mermaid
sequenceDiagram
  actor U as User
  participant UI as AuthProvider (Client)
  participant FB as Firebase Auth
  participant API as POST /api/auth/session
  participant Admin as Firebase Admin SDK
  participant DB as MongoDB (users & artisans)

  U->>UI: Sign in (Google Popup / Email & Password)
  UI->>FB: signInWithPopup / signInWithEmailAndPassword
  FB-->>UI: FirebaseUser + ID Token
  UI->>API: POST /api/auth/session (Bearer Token)
  API->>Admin: verifyIdToken(token, checkRevoked=true)
  Admin-->>API: Decoded UID, email, picture
  API->>DB: findOne({ firebaseUid })
  alt Existing User
    API->>DB: Update email, photoURL, updatedAt (preserve role!)
  else New User
    API->>DB: Insert UserDoc with safe default role="customer"
  end
  API->>DB: Check artisans collection for onboarding & approvalStatus
  API-->>UI: AppUser snapshot (role, artisanOnboardingCompleted, artisanApprovalStatus)
```

### C. Artisan Registration & Approval Workflow

```mermaid
flowchart TD
  Start["/register -> Choose 'Register as Artisan' (/register/artisan)"] --> AuthCheck{"Signed in?"}
  AuthCheck -->|No| AuthMethod["Google Sign-In OR Email + Password on submit"]
  AuthCheck -->|Yes| FormFill["Fill craftCategories, services, skills, bio, location, photos"]
  AuthMethod --> FormFill
  FormFill --> VoiceOpt["Optional: SmartVoiceAssistant (Web Speech + regex extractor)"]
  VoiceOpt --> PostAPI["POST /api/artisans (Bearer Token)"]
  PostAPI --> ZodCheck{"Zod Valid?"}
  ZodCheck -->|No| Err400["HTTP 400 VALIDATION_ERROR"]
  ZodCheck -->|Yes| CreateArtisan["Insert ArtisanDoc (approvalStatus='pending' unless admin)"]
  CreateArtisan --> UpgradeRole["If user.role=='customer', upgrade user.role='artisan' & registrationCompleted=true"]
  UpgradeRole --> DashPending["Redirect /dashboard/artisan (Shows Pending Banner, Order Creation Blocked)"]
  DashPending --> AdminApprove["Admin Dashboard -> PATCH /api/artisans/[id] (approvalStatus='approved')"]
  AdminApprove --> PublicDir["Visible in Public /artisans Directory & Can Create Orders"]
```

### D. Customer Registration & Enquiry Workflow

```mermaid
flowchart TD
  CStart["/register/customer"] --> CAuth["Google Sign-In or Email/Password signUpWithEmail"]
  CAuth --> CPost["POST /api/auth/register/customer"]
  CPost --> CSave["Update UserDoc: displayName, phone, location, accountType (customer|retailer), registrationCompleted=true"]
  CSave --> CDash["Redirect /dashboard -> /dashboard/customer"]
  Discover["Browse /artisans or /artisans/[id]"] --> NewEnq["/enquiries/new?artisanId=..."]
  NewEnq --> VoiceEnq["Optional KannadaVoiceInput + (If signed in) Cloudinary reference image"]
  VoiceEnq --> PostEnq["POST /api/enquiries (Rate limit 10/min/IP in-memory)"]
  PostEnq --> SaveEnq["Insert EnquiryDoc (status='new', referenceCode='KS-ENQ-XXXXX')"]
  SaveEnq --> Notif["Best-effort insert NotificationDoc (No UI reads it yet)"]
```

### E. Heritage Design Upload & Access-Control Workflow

```mermaid
flowchart TD
  HStart["/heritage (Authenticated artisan / coordinator / admin)"] --> HForm["Fill Design Metadata + Optional Cloudinary 'heritage' upload"]
  HForm --> HFlag{"containsSensitiveInfo checked? (default true)"}
  HFlag --> HPost["POST /api/heritage"]
  HPost --> ServerGuard["Server forces visibility='private', approvalStatus='draft' if sensitive OR unapproved artisan"]
  ServerGuard --> Stored["Stored in heritageDesigns"]
  Stored --> AdminReview["Admin views pending list in /dashboard/admin -> /heritage/[id]"]
  AdminReview --> RedactStep["PATCH /api/heritage/[id]: mark containsSensitiveInfo=false"]
  RedactStep --> ApproveStep["Admin PATCH: visibility='public', approvalStatus='approved'"]
  ApproveStep --> PublicVault["Visible on Public /heritage & /artisans/[id]"]
```

### F. Enquiry-to-Order Workflow

```mermaid
flowchart LR
  Enq["Customer Enquiry (status: new)"] --> ArtView["Artisan Dashboard / Coordinator Dashboard"]
  ArtView --> StatusPatch["PATCH /api/enquiries/[id] (status + internalNotes)"]
  StatusPatch --> Intended["Intended: Convert Enquiry -> Order (MISSING link in UI)"]
  ArtView --> ManualOrder["Current UI: Separate 'Create Order' form (omits enquiryId & customerId)"]
  ManualOrder --> OrderPost["POST /api/orders (Approved artisans / coordinators / admin only)"]
  OrderPost --> OrderDoc["OrderDoc saved (customerId=undefined -> invisible in /dashboard/customer)"]
```

### G. Image Upload & Storage Workflow

```mermaid
flowchart TD
  Select["User selects JPEG/PNG/WebP <= 5MB in CloudinaryImageUpload"] --> ClientVal["Client checks MIME & size + creates temporary ObjectURL preview"]
  ClientVal --> GetTok["AuthProvider.getIdToken()"]
  GetTok --> PostUp["POST /api/upload (multipart/form-data + Bearer Token)"]
  PostUp --> ServerAuth["verifyRequestAuth + Folder RBAC ('products'/'heritage' block 'customer')"]
  ServerAuth --> MagicBytes["Check JPEG/PNG/WebP magic bytes + <= 5MB"]
  MagicBytes --> Stream["cloudinary.uploader.upload_stream(folder: kaushalasetu/{folder}/{userId})"]
  Stream --> URLReturn["Returns persistent https://res.cloudinary.com/... URL"]
  URLReturn --> FormState["Calling page saves URL into MongoDB via profile/product/heritage/enquiry API"]
```

### H. Application Deployment Architecture

```mermaid
flowchart TB
  Repo["GitHub / Git Repo (D:/Projects/KAUSHALASETU)"] --> VercelBuild["Vercel Build & Serverless Deployment (kaushalasetu.vercel.app)"]
  VercelBuild --> CDN["Vercel Edge CDN (Static HTML, /brand/*, /journey/*, /sw.js)"]
  VercelBuild --> Serverless["Vercel Node.js Serverless Functions (/api/*)"]
  Serverless -->|"Works for /api/categories"| Atlas["MongoDB Atlas (kaushalasetu)"]
  Serverless -->|"Currently HTTP 500 on live"| FBAdminSvc["Firebase Auth / Admin Verification"]
  Serverless -.->|"Local verified ok; live 500"| CloudSvc["Cloudinary API"]
```
