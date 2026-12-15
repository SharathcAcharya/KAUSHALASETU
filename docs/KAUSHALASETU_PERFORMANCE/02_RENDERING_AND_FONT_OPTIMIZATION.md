# 02 — Rendering & Font Optimization

## Identified Problems
- `app/layout.tsx` loaded 4 Google Font families (`Noto_Sans_Kannada`, `Plus_Jakarta_Sans`, `Cormorant_Garamond`, `JetBrains_Mono`), all preloaded simultaneously (`218.4 KB` on every route).
- `JetBrains_Mono` (`39.5 KB` subset) is used only for minor monospace badges (design codes, stage counters `01 / 05`), not above-the-fold body copy or headings.
- `display: "swap"` was not explicitly declared on all `next/font/google` configs.

## Changes Implemented
- **`app/layout.tsx`:**
  - Declared `display: "swap"` explicitly on `Noto_Sans_Kannada`, `Plus_Jakarta_Sans`, `Cormorant_Garamond`, and `JetBrains_Mono`.
  - Set `preload: false` on `JetBrains_Mono`.
- Preserved the deterministic `useHydrated()` (`useSyncExternalStore`) hydration guard in `AuthProvider`, `Navbar`, `LanguageSelector`, `NotificationBell`, and `app/page.tsx` with zero `suppressHydrationWarning`.

## Before vs. After Measurements (Local `next start`)

| Route | Baseline Font Transfer | After Font Transfer | Delta |
|---|---:|---:|---:|
| `/artisans` | `218.4 KB` | **`178.9 KB`** | **`-39.5 KB (-18.1%)`** |
| `/register/artisan` | `218.4 KB` | **`178.9 KB`** | **`-39.5 KB (-18.1%)`** |
| `/` (uses mono stage badges) | `218.4 KB` | `218.4 KB` (deferred off preload path) | Loaded on demand |
| `/heritage` (uses mono design codes) | `218.4 KB` | `218.4 KB` (deferred off preload path) | Loaded on demand |

## Remaining Limitations
- `Noto_Sans_Kannada` (`88.7 KB` woff2) is essential for Kannada-first legibility and remains preloaded. Further reduction would require custom glyph subsetting or fewer font weights (e.g., dropping weight `500` or `700`).
