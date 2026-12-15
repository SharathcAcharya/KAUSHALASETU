# 11 — Cloudinary, Media Pipeline & Static Asset Audit

## 1. Cloudinary Server Integration
- **Credential Status (`.env`):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` all present.
- **Connectivity Verification:** Direct `cloudinary.api.ping()` executed cleanly in Node and returned `CLOUDINARY_PING: ok`. (Previously documented permission error `403` for a Media Library restricted key was handled in `app/api/upload/route.ts#L162-L167` with a descriptive error code `CLOUDINARY_PERMISSION_DENIED`.)
- **Primary Upload Path (`POST /api/upload`, `app/api/upload/route.ts`):**
  - Verifies Firebase ID token + active MongoDB user (`verifyRequestAuth`).
  - Validates folder allowlist: `artisans`, `profiles`, `portfolios`, `products`, `heritage`, `enquiries`.
  - Role check: restricts `products` and `heritage` folders to `["artisan", "coordinator", "admin"]` (`#L70-L79`).
  - Validates MIME (`image/jpeg`, `image/png`, `image/webp`), size (`1 byte` to `5 MB`), AND binary magic bytes (`JPEG FF D8 FF`, `PNG 89 50 4E 47`, `WebP RIFF....WEBP`, `#L17-L37`).
  - Streams upload server-side via `cloudinary.uploader.upload_stream` into `kaushalasetu/{folder}/{userId}` and returns `{ url: secure_url, publicId, width, height }` (`HTTP 201`).
  - Unauthenticated call verified locally returning `HTTP 401`.
- **Unused Signed Upload Endpoint (`POST /api/upload/sign`):** Exists (`app/api/upload/sign/route.ts`), validates metadata via Zod (`#L10-L14`), signs `{ timestamp, folder }`, but lacks `"products"` in folder enum and is NOT called by `CloudinaryImageUpload`.

## 2. Frontend Upload Component (`components/upload/cloudinary-image-upload.tsx`)
- Supports single (`profile`, `heritage`, `enquiry`) and `multiple` (`portfolio`, `products`) uploads (`#L17,L58-L91`).
- Displays temporary `URL.createObjectURL(file)` preview while uploading, revokes object URL (`#L81`) immediately after server upload succeeds, and passes back the permanent `res.cloudinary.com` HTTPS URL.
- **UX Limitation 1:** When `multiple={false}` and `currentUrl` is set, user must click Remove before selecting another image (`#L105-L130`). When `multiple={true}` (like Artisan Portfolio or Products), `currentUrl` isn't passed so user uploads sequentially and deletes via the parent's thumbnail grid.
- **UX Limitation 2:** `enquiries/new` and `register/artisan` hide upload controls if user is not signed in (`app/enquiries/new/page.tsx#L223`, `app/register/artisan/page.tsx#L438,L479`). On `/register/artisan`, if a user enters email/password without Google Sign-In first, they cannot attach profile or portfolio photos during registration and must return to `/dashboard/artisan` afterward.
- **Leakage / Orphaned Asset Gap:** Removing a photo in the UI or failing form submission does NOT call `cloudinary.uploader.destroy()` on previously uploaded Cloudinary assets, leaving orphaned images in Cloudinary storage.

## 3. Public Brand & Static Photography Assets Inventory (`public/`)

| Asset Path | File Size | Purpose | Audit Finding |
|---|---|---|---|
| `public/KaushalaSetu_ Heritage Meets Digital Craft.png` | `2005.2 KB` | Original backup official logo | Exact byte duplicate of `public/brand/kaushalasetu-logo.png`. |
| `public/brand/kaushalasetu-logo.png` | `2005.2 KB` | Full official logo (`BrandLogo variant="full"`, OG image) | **2.0 MB uncompressed PNG** (`1536x1024`), used on `/login` & OG metadata; heavy for mobile/social crawlers. |
| `public/brand/kaushalasetu-emblem.png` | `315.1 KB` | Emblem-only icon (`BrandLogo variant="compact" | "emblem"`, SW precache) | Served on every page (`Navbar`, `Footer`) & precached by SW; also heavy at `315 KB`. |
| `public/icons/icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png` | `48 KB`, `315.1 KB`, `168.8 KB` | PWA manifest icons | Verified referenced in `app/manifest.ts` & `public/sw.js`. |
| `public/journey/hero-craft.jpg` & 11 stage JPEGs (`goldsmith/*`, `woodcraft/*`) | `651.8 KB` – `922.6 KB` each (~`9.9 MB` total) | Homepage Hero, Goldsmith Journey (5 stages), Woodcraft Journey (5 stages + drawing toggle), Woodcraft Services thumbnails | High visual quality editorial photography, **but served unoptimized as 650–920 KB raw JPEGs** (`next/image` helps on served widths, though large sources bloat repo & CDN transfer). |
| `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` | `< 1.4 KB` each | Unused `create-next-app` starter SVGs | Dead boilerplate files remaining in `public/`. |
| `<img ...>` instead of `next/image` | Multiple pages | Artisan avatars, portfolio cards, product cards, lightbox | Pages disable `@next/next/no-img-element` ESLint rule (`artisan-card.tsx`, `heritage/page.tsx`, `dashboard/*`) even though `next.config.ts#L6-L12` configures `res.cloudinary.com` in `images.remotePatterns`. |
