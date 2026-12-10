# KaushalaSetu — Progressive Web App (PWA) Setup & Verification

## 1. PWA Manifest & Icons
- **Manifest**: `app/manifest.ts` (`/manifest.webmanifest`)
  - `name`: `KaushalaSetu – Digital Heritage and Business Empowerment`
  - `short_name`: `KaushalaSetu`
  - `start_url`: `/`
  - `display`: `standalone`
  - `orientation`: `portrait-primary`
  - `theme_color`: `#A98445`
  - `background_color`: `#F5F1E8`
- **Icons** (generated from the official KaushalaSetu emblem):
  - `public/icons/icon-192x192.png` (`192×192`)
  - `public/icons/icon-512x512.png` (`512×512`)
  - `public/icons/icon-maskable-512x512.png` (`512×512`, `purpose: "maskable"` with safe padding)

## 2. Service Worker & Caching Rules (`public/sw.js`)
- **Static Assets (`/_next/static/`, `/icons/`, `/brand/`)**: Stale-While-Revalidate in `kaushalasetu-static-v1`.
- **HTML Navigation**: Network-First with `/offline` fallback (`app/offline/page.tsx`) when offline.
- **Security Exclusions (Never Cached)**:
  - `/api/**` (all API routes & Firebase token verification)
  - `/dashboard/**` (role-based private dashboards)
  - `/login` (authentication flow)
  - Firebase authentication tokens and private heritage records are never stored in Service Worker caches.

## 3. Install & Offline UX
- `components/pwa/install-prompt.tsx`: Handles `beforeinstallprompt` on Android/Desktop, provides iOS Safari Add to Home Screen instructions, hides automatically in `standalone` mode, and respects dismissal.
- `components/pwa/online-status.tsx`: Registers `/sw.js`, notifies users of Service Worker updates (`SKIP_WAITING`), and shows a clear offline banner explaining that sign-in, enquiries, and live records require internet access.

## 4. Verifying Installability in Browser DevTools
1. Open the deployed HTTPS site (or `http://localhost:3000` in Chrome/Edge).
2. Open **DevTools → Application → Manifest** to confirm icons (`192×192`, `512×512`, `maskable`), `start_url`, and `display: standalone`.
3. Open **DevTools → Application → Service Workers** to confirm `/sw.js` is activated and running.
4. Click the browser address-bar **Install** icon (or the in-app Install banner on Android).
