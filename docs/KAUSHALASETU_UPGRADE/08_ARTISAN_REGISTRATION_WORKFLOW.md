# Phase E — Artisan Registration End-to-End Workflow (`08_ARTISAN_REGISTRATION_WORKFLOW.md`)

1. **Entry Hub ([/register](file:///d:/Projects/KAUSHALASETU/app/register/page.tsx)):** User explicitly picks **Register as an Artisan (`ಕುಶಲಕರ್ಮಿಯಾಗಿ ನೋಂದಾಯಿಸಿ`)** -> routes to `/register/artisan`.
2. **Mode Choice ([/register/artisan](file:///d:/Projects/KAUSHALASETU/app/register/artisan/page.tsx)):**
   - If a previously interrupted draft exists in `localStorage`, a restore banner offers resuming or starting fresh.
   - User picks **೧. ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ** (Voice) or **೨. ಕೈಯಾರೆ ನೋಂದಣಿ** (Manual).
3. **Guided Voice Q&A (`ArtisanOnboardingAssistant`):**
   - Walks through 8 Kannada/English questions (name, town/village, craft category, years of experience, craft-specific skills, custom services, work bio, preferred contact method).
   - Every answer renders in an editable box and saves progressively into `localStorage` draft.
   - Summary view highlights any missing required fields and lets the user edit any answer before proceeding.
4. **Review, Identity Verification & Guided Photographs:**
   - User reviews populated form fields, links Google or Email/Password authentication, and optionally uploads Profile Photograph (`folder="profiles"`) + up to 20 Portfolio Photos (`folder="portfolios"`) via Cloudinary.
   - Submitting sends `confirmBecomeArtisan: true` to `POST /api/artisans`, clears `localStorage` draft, sets artisan `approvalStatus: "pending"` (unless admin), updates `users.role = "artisan"`, and routes to `/dashboard/artisan`.
5. **Post-Submit Pending State:** `/dashboard/artisan` displays clear `pendingApprovalTitle` banner, lets the artisan continue adding photos, products, and private heritage drafts, and blocks confirmed order creation (`403`) & public listing until approved by an admin.
