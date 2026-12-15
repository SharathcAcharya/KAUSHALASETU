# KaushalaSetu — Next.js 16.5.0 React Hydration Mismatch Fix Report

**Date:** 2026-12-15  
**Framework:** Next.js `16.5.0` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`) + React `19.3.1`  
**Target Area:** `app/layout.tsx` (`RootLayout`), `AuthProvider`, `Navbar`, `LanguageSelector`, `NotificationBell`, `app/page.tsx`

---

## 1. Exact Root Cause of the Hydration Mismatch

The hydration mismatch (`Server: <div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true">` vs `Client: <Link href="/register">` in `components/layout/navbar.tsx`, alongside `AuthProvider` and `NotificationBell` inside `RootLayout`) resulted from two interacting causes:

1. **Context Mutation Outside `<Suspense>` Before Nested Boundary Hydration (`app/layout.tsx` + React 19 + Next.js 16 `cacheComponents: true`):**
   - `app/layout.tsx` mounts `<LanguageProvider initialLocale="kn">` and `<AuthProvider>` **above** `<Suspense fallback={...}><Navbar /></Suspense>` (the `<Suspense>` boundary is required because `Navbar` calls `usePathname()` under `cacheComponents: true`, especially on Partial Prerender routes `/artisans/[id]` and `/heritage/[id]`).
   - During SSR / static shell prerendering, `AuthProvider` started with `loading = true` (`status = "loading"`), so `<Navbar />` emitted the loading placeholder (`bg-[#ece6da]/70`) and `<NotificationBell />` emitted `null`.
   - On the client, React hydrates the outer providers (`LanguageProvider`, `AuthProvider`) first. Their `useEffect` hooks (`onAuthStateChanged` and `localStorage` locale restoration) could resolve and mutate context (`status` -> `"unauthenticated"` / `"authenticated"`, `locale` -> `"en"`) **before** React hydrated `<Navbar />` and `<NotificationBell />` inside `<Suspense>`.
   - When `<Navbar />` performed its initial hydration render, `useAuth()` returned the already-updated client state (`"unauthenticated"`), causing `Navbar` to render `<Link href="/register">` on its first client render pass against SSR HTML containing `<div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true">`.

2. **Non-Deterministic Initial Loading State & Missing Race Guards in `AuthProvider` (`components/providers/auth-provider.tsx`):**
   - `AuthProvider` previously initialized `const [loading, setLoading] = useState(firebaseConfigured)` rather than an unconditional `true` until client mount + Firebase initialization completed, and left `loading` permanently `true` if `firebaseConfigured` was true while `getFirebaseClientAuth()` returned `null`.
   - `onAuthStateChanged` had no unmount cancellation or active-UID/sequence guard around `await syncWithBackend(user)`.

---

## 2. Files Inspected and Modified

### Inspected
- `app/layout.tsx`
- `app/page.tsx`
- `app/dashboard/page.tsx`
- `app/artisans/[id]/page.tsx`
- `app/heritage/[id]/page.tsx`
- `app/enquiries/new/page.tsx`
- `app/register/artisan/page.tsx`
- `components/providers/auth-provider.tsx`
- `components/providers/language-provider.tsx`
- `components/layout/navbar.tsx`
- `components/layout/language-selector.tsx`
- `components/layout/notification-bell.tsx`
- `components/layout/footer.tsx`
- `components/pwa/online-status.tsx`
- `components/pwa/install-prompt.tsx`
- `lib/auth/firebase-client.ts`
- `lib/i18n/index.ts`, `lib/i18n/types.ts`, `lib/i18n/kn.ts`, `lib/i18n/en.ts`, `lib/i18n/tcy.ts`
- `lib/utils.ts`
- `next.config.ts`

### Created / Modified
- **Created:** `lib/hooks/use-hydrated.ts` — Shared `useHydrated()` hook built on React's `useSyncExternalStore(() => () => {}, () => true, () => false)`.
- **Modified:** `components/providers/auth-provider.tsx` — Deterministic `loading = true` initial state, `useHydrated()` gate on `status`/`loading`, `useEffect` fallback if client auth is unavailable, `activeUidRef` + `eventSeq` cancellation guards, clean `unsubscribe()`.
- **Modified:** `components/layout/navbar.tsx` — Pre-hydration deterministic lock (`hydrated ? status : "loading"`, `hydrated ? t : getDictionary(DEFAULT_LOCALE)`), consistent desktop/mobile skeleton dimensions (fixed mobile skeleton visibility in the mobile drawer), and role-specific dashboard routing & labels (`customer` -> `/dashboard/customer`, `artisan` -> `/dashboard/artisan` or `/register/artisan` when `artisanOnboardingCompleted === false`, `coordinator` -> `/dashboard/coordinator`, `admin` -> `/dashboard/admin`).
- **Modified:** `components/layout/language-selector.tsx` — Pre-hydration deterministic `"kn"` snapshot via `useHydrated()` so `LanguageSelector` inside `<Suspense>` never mismatches if `localStorage` holds `"en"` or `"tcy"`.
- **Modified:** `components/layout/notification-bell.tsx` — Pre-hydration `useHydrated()` guard, no fetches during SSR, and automatic reset + user-scoped fetch guard (`activeUserKey` = `appUser?.id || firebaseUser?.uid`) so signing out or switching accounts immediately clears `items`, `unreadCount`, and `open` without stale cross-account leakage.
- **Modified:** `app/page.tsx` — `useHydrated()` guard around `authenticatedDashboardHref` and `artisanCtaHref`.
- **Created:** `tests/unit/navbar-hydration.test.tsx` — Vitest + React 19 `renderToString` / `hydrateRoot` hydration parity, role control, and `NotificationBell` account-isolation tests.
- **Created:** `tests/e2e/hydration.spec.ts` — Playwright production-server (`next start`) multi-route, reload, language-persistence, and mobile/desktop console & hydration monitor test.

---

## 3. Authentication Initialization & UI Strategy

1. **`useSyncExternalStore` Hydration Primitive (`lib/hooks/use-hydrated.ts`):**
   - React uses `getServerSnapshot` (`false`) during both SSR and the initial hydration pass—even inside deferred/streamed `<Suspense>` boundaries whose ancestor providers already ran client effects—and switches synchronously to `getSnapshot` (`true`) once hydration completes.
   - This eliminates the root mismatch without `suppressHydrationWarning`, without `dynamic(..., { ssr: false })`, and without artificial `setTimeout` workarounds.
2. **Deterministic `AuthProvider`:**
   - Starts with `loading = true` unconditionally on SSR and initial client render.
   - Subscribes to Firebase `onAuthStateChanged` inside `useEffect`, cleans up `unsubscribe()` on unmount, and guards asynchronous `/api/auth/session` sync responses using `activeUidRef` and `eventSeq`.
   - Keeps `status = "loading"` until `!hydrated === false` and Firebase auth emits its first resolved result (or missing config is detected inside `useEffect`).
3. **Navbar & Role-Specific Controls:**
   - Before hydration completes: desktop renders two `h-9 w-[88px]` loading blocks (`bg-[#ece6da]/70`) matching the Register/Login button height; mobile drawer renders matching full-width `h-10` loading blocks.
   - Unauthenticated: renders `/register` and `/login`.
   - Authenticated:
     - Customer -> `/dashboard/customer`
     - Artisan (onboarded) -> `/dashboard/artisan`; Artisan (incomplete onboarding) -> `/register/artisan`
     - Coordinator -> `/dashboard/coordinator`
     - Admin -> `/dashboard/admin`
   - Displays role-aware labels (`effectiveT.roles[role] · Dashboard`) while staying compact at `lg` (`1024px`) and showing full labels on `xl` (`1280px+`) and mobile drawer.

---

## 4. Audit of Other Browser-Dependent Rendering in `RootLayout`

- **`LanguageProvider` + `LanguageSelector`:** `LanguageProvider` reads `localStorage` inside `useEffect` (`queueMicrotask`). `LanguageSelector` now also uses `useHydrated()` so a `<Suspense>` boundary around `<Navbar />` cannot mismatch against `"en"`/`"tcy"` in `localStorage`.
- **`NotificationBell`:** Returns `null` during SSR and pre-hydration, fetches only after `hydrated && status === "authenticated" && activeUserKey`, and resets state (`items = []`, `unreadCount = 0`, `open = false`) on sign-out or user switch (`appUser?.id` / `firebaseUser?.uid`), with `latestUserKeyRef` preventing stale responses from overwriting a newer session.
- **`OnlineStatus` & `InstallPrompt`:** Both initialize deterministic server-safe defaults (`isOffline = false`, `waitingWorker = null`, `dismissed = true`, `deferredPrompt = null`, `showIosHint = false`) and attach listeners inside `useEffect`.
- **`app/page.tsx`:** Uses `useHydrated()` alongside `status === "authenticated"` for `authenticatedDashboardHref` and `artisanCtaHref`.

---

## 5. Verification & Test Results

All checks were executed after the final code and test edits:

| Check | Command | Result |
|---|---|---|
| ESLint | `npm run lint` | **Passed** (0 errors, 0 warnings) |
| TypeScript | `npx tsc --noEmit` | **Passed** (0 errors) |
| Vitest Unit & Integration | `npm test` | **Passed** — 6 test files, 29 tests passed (including 7 new hydration, role-control, and `NotificationBell` isolation tests in `tests/unit/navbar-hydration.test.tsx`) |
| Production Build | `npm run build` | **Passed** — Next.js `16.5.0` (Turbopack) compiled and generated 38/38 static & PPR routes |
| Playwright E2E (`next start`) | `npx playwright test --reporter=list` | **Passed** — 5/5 E2E tests passed across desktop (`1440x900`) and mobile (`390x844`), including `tests/e2e/hydration.spec.ts` checking `/`, `/artisans`, `/artisans/[id]`, `/heritage`, `/heritage/[id]`, `/login`, `/register`, `/register/artisan`, `/register/customer`, `/dashboard`, `/dashboard/artisan`, `/dashboard/customer`, repeated reloads, and Kannada/English/Tulu reloads with **zero hydration warnings/errors** |

---

## 6. Known Notes & Limitations

- Live interactive Google OAuth sign-in in Chrome requires real Google account interaction and cannot run unattended in CI; authenticated multi-role Navbar and NotificationBell transitions (`loading` -> `authenticated` -> account switch -> `signOut`) are verified via mocked Firebase `onAuthStateChanged` + React 19 `hydrateRoot` and Vitest/RTL tests in `tests/unit/navbar-hydration.test.tsx`.
- When running `next start` locally outside Vercel edge deployment, `/_vercel/insights/script.js` and `/_vercel/speed-insights/script.js` return local 404 responses (Vercel injects those routes in hosted deployments); `tests/e2e/hydration.spec.ts` specifically excludes only those two local script 404s while failing on any other console error or hydration warning.
