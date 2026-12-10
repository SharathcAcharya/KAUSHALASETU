# KaushalaSetu — Homepage Hero Viewport & Responsive Refinement Report

**Date:** 2026-12-09  
**Project:** KaushalaSetu (`D:\Projects\KAUSHALASETU`)

---

## 1. Root Cause Identified
1. **Unconstrained Hero Height**: The Hero `<section>` in `app/page.tsx` used fixed vertical padding (`py-10 sm:py-16 lg:py-20`) without a viewport-based `min-height`. On desktop viewports (`1366×768`, `1440×900`, `1920×1080`), the hero ended above the bottom of the screen, allowing the dark `#1F211F` background of the Goldsmith Journey (`section:nth-child(2)`) to peek in as a horizontal strip at the bottom of the initial viewport.
2. **Missing Header Height Variable**: `components/layout/navbar.tsx` and the `<Suspense>` fallback in `app/layout.tsx` did not share a CSS custom property for header height.

---

## 2. Changes Implemented
- **`app/globals.css`**: Defined `--header-height: 4.25rem` (`68px`) in `:root`.
- **`components/layout/navbar.tsx`**: Set the header bar height explicitly to `h-[calc(var(--header-height)-1px)]` (plus `1px` bottom border = `4.25rem` total).
- **`app/layout.tsx`**: Updated the `<Navbar />` `<Suspense>` fallback to `h-[var(--header-height)]` to prevent layout shift during hydration.
- **`app/page.tsx`**:
  - Applied `min-h-[calc(100svh-var(--header-height))] flex items-center` to the Hero `<section>` so the Hero fills the entire initial viewport below the header on all screen sizes, preventing the dark Goldsmith Journey section from peeking into the first screen while keeping normal scrolling intact.
  - Tuned responsive padding (`py-6 sm:py-8 lg:py-8`), headline sizing (`text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-[3.15rem]`), and hero image sizing (`max-w-[440px] lg:max-w-[460px] xl:max-w-[520px]`) so the complete 2-column desktop hero fits comfortably even at `1366×768` (`700px` below header).

---

## 3. Verification Status
- `npm run lint`: Passed (0 errors, 0 warnings).
- `npx tsc --noEmit`: Passed (0 errors).
- `npm run build`: Passed (29/29 routes compiled).
- **Production Server Rendered HTML (`http://localhost:3025/`)**: Verified `HTTP 200`, `lang="kn"`, and presence of `min-h-[calc(100svh-var(--header-height))]` in the rendered Hero markup.
- **Automated Chrome Viewport Inspection**: Blocked because Chrome remote debugging is not enabled (`DevToolsActivePort` `ENOENT`). To run automated multi-viewport browser checks, enable remote debugging at `chrome://inspect/#remote-debugging` in Chrome.
