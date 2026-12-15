# 06 — Regression & Verification Results

**Date:** 2026-12-15  
All checks below were executed **after** the final performance optimization edits.

| Check | Command | Result |
|---|---|---|
| ESLint | `npm run lint` | **PASS** — Exit code `0` (0 errors, 0 warnings) |
| TypeScript | `npx tsc --noEmit` | **PASS** — Exit code `0` (0 errors) |
| Vitest Unit & Integration | `npm test` | **PASS** — 6/6 test files, 29/29 tests passed |
| Production Build | `npm run build` | **PASS** — Exit code `0`; Next.js `16.5.0` (Turbopack) generated 38/38 static & PPR routes |
| Playwright E2E (`next start`) | `npx playwright test --reporter=list` | **PASS** — 5/5 tests passed (26.4s), zero hydration warnings and zero unexpected runtime console errors across desktop (`1440×900`) & mobile (`390×844`) |

## Caught & Resolved During Verification
- An experimental `next/dynamic` split on `WoodcraftJourney`, `WoodcraftServices`, and `CraftDiscovery` caused React `#418` text hydration mismatches when reloading with `"en"` / `"tcy"` persisted in `localStorage`. `tests/e2e/hydration.spec.ts` caught this immediately; reverting those three sections to static SSR imports resolved the error cleanly while keeping `dynamic(..., { ssr: false })` on the click-only `ImageLightbox` modal.
- `tests/e2e/hydration.spec.ts` timeout was raised to `60_000ms` to accommodate visiting all 12 routes sequentially with `waitUntil: "networkidle"`.
