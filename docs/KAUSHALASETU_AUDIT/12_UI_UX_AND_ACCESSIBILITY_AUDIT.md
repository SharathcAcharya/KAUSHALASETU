# 12 — UI/UX, Design System, Kannada-First & Accessibility Audit

## 1. Visual Design System Consistency (Partial Token Migration)
- **Defined Brand Palette (`app/globals.css#L3-L20`):**
  - Warm ivory `#f5f1e8`, deep charcoal `#1f211f`, warm white `#fcfaf5`, muted sand `#ece6da`, border `#dcd4c4`, terracotta `#a65e45`, antique gold `#a98445`, secondary grey `#77746d`.
- **Inconsistent Legacy Palette Remnants Found in Code:** Several UI primitives and secondary pages still hardcode pre-redesign hex values (`#1c2536` navy, `#546070` slate, `#9e4f28` rust, `#e2d8c8` / `#d6c9b4` border, `#faf7f2`) instead of unified CSS variables or the editorial palette (`#1f211f`, `#a65e45`, `#77746d`, `#dcd4c4`):
  - `components/ui/input.tsx#L12`, `select.tsx#L12`, `textarea.tsx#L10`, `card.tsx#L45`
  - `components/layout/footer.tsx`, `language-selector.tsx`, `brand-logo.tsx#L24,L74`
  - `app/artisans/page.tsx`, `app/artisans/[id]/page.tsx`, `app/heritage/page.tsx`, `app/heritage/[id]/page.tsx`, `app/enquiries/new/page.tsx`, `app/login/page.tsx`, `app/dashboard/customer/page.tsx`, `app/dashboard/coordinator/page.tsx`, `app/dashboard/artisan/page.tsx` (mixes both palettes!).

## 2. Responsive & Mobile-First Audit (320px to 1920px, Source-Code Verified)
- **Homepage Hero (`app/page.tsx#L95-L174`):** `min-h-[calc(100svh-var(--header-height))]` (`4.25rem` header height matching `h-[calc(var(--header-height)-1px)]` in `navbar.tsx#L30`), responsive `grid-cols-1 lg:grid-cols-12`, Kannada-wrapped fluid headline (`text-3xl sm:text-4xl lg:text-[2.75rem] xl:text-[3.15rem]`), stackable CTA group (`flex-wrap`), no horizontal overflow wrappers detected.
- **Sticky Journeys (`jewellery-journey.tsx#L87-L94`, `woodcraft-journey.tsx#L96-L103`):** Uses `lg:min-h-[320vh]` sticky frame ONLY on `>= 1024px` (`lg:`) when `prefers-reduced-motion` is false; collapses cleanly to normal flow on mobile/tablet (`320px`–`1023px`) and disabled motion!
- **Navbar (`navbar.tsx#L61-L115`):** On viewports `< 640px` (`sm:`), desktop Register/Login/Language controls hide behind the `44x44px` (`h-11 w-11`) mobile menu button (`lg:hidden`). Note: mobile users must open the hamburger drawer to access Language Selector (`hidden md:block` at `#L62`).
- **Touch Targets:** `Button` defaults to `min-h-11` (`44px`), `Input`/`Select` use `min-h-11` (`44px`). Good mobile tap ergonomics; however `LanguageSelector` buttons use `min-h-8` (`32px`, `language-selector.tsx#L33`) and some `sm` buttons use `min-h-9` (`36px`).

## 3. Kannada-First & i18n Audit
- **Default Locale:** Kannada (`kn`) on initial SSR (`lang="kn"`).
- **Hardcoded Mixed-Language Strings Found:**
  1. `app/login/page.tsx#L145` & `app/register/customer/page.tsx#L189` & `app/register/artisan/page.tsx#L251`: Label `"Email *"` is hardcoded in English.
  2. `app/dashboard/artisan/page.tsx` (`#L708-L770`) & `app/login/page.tsx` (`#L70-L73`, `#L157`, `#L185-L217`) & `app/register/*`: Several inline `locale === "en" ? ... : ...` ternary checks bypass `t.*` dictionaries — meaning **Tulu (`tcy`) users see Kannada here** (acceptable fallback, though not centralized in `lib/i18n/types.ts`).
  3. `app/dashboard/admin/page.tsx#L295,L412,L415`: Hardcoded `"yrs"`, `"photos"`, `"Retailer"`, `"Onboarded"` in English regardless of `locale === "kn"`.

## 4. Accessibility (a11y) Audit
- **Strengths:** Semantic `<header>`, `<nav aria-label="...">`, `<main>`, `<footer>`, `<dl>/<dt>/<dd>` on heritage detail, `role="status" aria-live="polite"` on `KannadaVoiceInput`, `role="dialog" aria-modal="true"` with `Escape`/`ArrowLeft`/`ArrowRight` in `ImageLightbox`, `focus-visible:ring-2`.
- **Issues Found:**
  1. **Form Labels Missing `htmlFor` / `id` Associations:** Nearly all forms (`login`, `register/*`, `enquiries/new`, `heritage`, `dashboard/*`) render `<label>` above `<Input>` / `<Select>` / `<Textarea>` without `htmlFor` + `id` linkage (`customer/page.tsx`, `artisan/page.tsx`, `admin/page.tsx` placeholder-only inputs in several sections!). Screen readers cannot announce field labels reliably.
  2. **Focus Trap & Focus Return Missing in `ImageLightbox`:** Pressing `Tab` inside `ImageLightbox` can move keyboard focus to underlying page elements; closing does not restore focus to the triggering thumbnail.
  3. **Missing Skip-to-Content Link:** Root `app/layout.tsx` lacks a `"Skip to main content"` link before `<Navbar />`.
  4. **Alt Text Empty on Portfolio/Product Thumbnails:** `app/register/artisan/page.tsx#L464`, `app/dashboard/artisan/page.tsx#L779` use `alt=""` inside interactive grids or near remove buttons.
