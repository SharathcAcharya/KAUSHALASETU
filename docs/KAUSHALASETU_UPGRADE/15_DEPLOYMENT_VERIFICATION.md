# Phase G — Deployment Verification Report (`15_DEPLOYMENT_VERIFICATION.md`)

## 1. Local Production Verification (`next start`)
- `npm run build`: **PASSED (`BUILD_EXIT=0`)**.
- Local `next start` health check: `GET /api/health` returned **`HTTP 200`** with `{ database: { configured: true, connected: true }, firebaseAdmin: { configured: true, initialized: true, projectIdConsistent: true }, cloudinary: { configured: true } }`.
- Unauthenticated `GET /api/admin/stats` returned **`HTTP 401`** `UNAUTHENTICATED`.
- SEO metadata routes (`/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`) verified **`HTTP 200`** via Playwright E2E against `next start`.

## 2. Live Vercel Production (`https://kaushalasetu.vercel.app/`) — **BLOCKED / OWNER ACTION REQUIRED**
Because this workspace does not have Vercel CLI credentials (`NO_VERCEL_CLI`) or permission to push/deploy directly to the remote repository (`origin`) / Vercel Dashboard, the updated upgrade commits have **not** been deployed to `https://kaushalasetu.vercel.app/` yet:
- Currently deployed live production still reflects commit `82ad922`, where 9 API endpoints return `HTTP 500` empty body.
- **Required Owner Verification Steps After Pushing & Deploying to Vercel:**
  1. Push changes to `origin/main` and confirm Vercel production deployment builds cleanly (`Node.js` runtime).
  2. Confirm all `.env.example` variables are populated in **Vercel -> Project Settings -> Environment Variables (Production)**.
  3. Confirm `kaushalasetu.vercel.app` is listed under **Firebase Console -> Authentication -> Authorized domains**.
  4. Verify `GET https://kaushalasetu.vercel.app/api/health` returns `HTTP 200` with `initialized: true` and `connected: true`.
  5. Test live Google Sign-In, Customer/Artisan registration, Cloudinary photo upload, enquiry-to-order linkage, and notifications using dedicated test accounts.
  6. Confirm incoming events in **Vercel -> Analytics** and **Vercel -> Speed Insights** dashboards.
