# Phase F — Customer & Artisan End-to-End Workflows (`09_CUSTOMER_AND_ARTISAN_WORKFLOWS.md`)

## 1. Customer & Retailer Discovery-to-Order Lifecycle
1. **Discovery ([/artisans](file:///d:/Projects/KAUSHALASETU/app/artisans/page.tsx), [/artisans/[id]](file:///d:/Projects/KAUSHALASETU/app/artisans/[id]/page.tsx)):** Filter by craft, district, service, or Kannada/English keyword; only `approved` & `public` artisans and their approved products appear. Contact details (`phone`/`whatsapp`) appear ONLY when the artisan opted in (`preferredMethod !== "platform"`).
2. **Enquiry Submission ([/enquiries/new](file:///d:/Projects/KAUSHALASETU/app/enquiries/new/page.tsx)):** Customer submits enquiry with optional Kannada voice description (`KannadaVoiceInput`). Signed-in customers automatically attach `customerId` (`POST /api/enquiries`) and can attach a Cloudinary reference image. Artisan receives an immediate in-app `NotificationDoc`.
3. **Artisan Review & Conversion ([/dashboard/artisan](file:///d:/Projects/KAUSHALASETU/app/dashboard/artisan/page.tsx)):** Artisan views enquiries (never exposing internal notes to customers), updates status (`viewed` -> `contacted` -> `discussion`), adds private internal notes, and—once admin-approved—clicks **"Create Order (`KS-ENQ-XXXXX`)"** to link `enquiryId` & `customerId` via `POST /api/orders`.
4. **Order Tracking & Notifications ([/dashboard/customer](file:///d:/Projects/KAUSHALASETU/app/dashboard/customer/page.tsx), [NotificationBell](file:///d:/Projects/KAUSHALASETU/components/layout/notification-bell.tsx)):** Customer sees real-time status updates, agreed price/delivery notes, and notifications in Navbar Bell and Customer Dashboard. Duplicate conversion of the same active enquiry returns `409 Conflict`.

## 2. Artisan Dashboard Organization
Organized into accessible Kannada section anchors (`#artisan-profile`, `#artisan-skills`, `#artisan-services`, `#artisan-photos`, `#artisan-enquiries`, `#artisan-orders`, `#artisan-heritage`, `#artisan-notifications`, `#artisan-settings`) with onboarding guidance & approval status banners.

## 3. Reviews Policy (Pilot Scope Decision)
Verified order-tied customer reviews (`reviews` collection schema in `lib/db/collections.ts`) remain **explicitly deferred** for post-pilot Phase 2 after live transactions establish verified `delivered` orders, avoiding an empty/misleading review UI during the pilot launch.
