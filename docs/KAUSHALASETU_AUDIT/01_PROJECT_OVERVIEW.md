# 01 — Project Overview

## 1. Platform Identity & Mission
- **Platform Name:** KaushalaSetu (`ಕೌಶಲಸೇತು`)
- **Subtitle:** Digital Heritage and Business Empowerment Platform for Traditional Artisans (`ಪಾರಂಪರಿಕ ಕುಶಲಕರ್ಮಿಗಳ ಡಿಜಿಟಲ್ ಪರಂಪರೆ ಮತ್ತು ವ್ಯಾಪಾರ ಸಬಲೀಕರಣ ವೇದಿಕೆ`)
- **Primary Target Craft & Region:** Coastal Karnataka (`Udupi`, `Dakshina Kannada`, `Uttara Kannada`) Vishwakarma and traditional artisans — starting with traditional goldsmiths/silversmiths (Mallige Sara, Karimani, Kasatali, pooja items, repairs) and expanding to carpentry/woodcraft, blacksmithing, stone sculpture, and other traditional crafts (`lib/db/seed-data.ts#L8-L64`).
- **Three Core Pillars Identified in Code:**
  1. **PRESERVE:** Digital Heritage Vault (`app/heritage/`, `app/api/heritage/`) for archiving sketches, historical designs, notebook references, and redacted artifacts with privacy controls.
  2. **EMPOWER:** Artisan registration, profile & portfolio management, voice-assisted smart profile/product entry (`components/voice/smart-voice-assistant.tsx`), product catalogue (`app/api/products/`), and order tracking (`app/api/orders/`).
  3. **CONNECT:** Public craft discovery journeys (`components/home/`), searchable artisan directory (`app/artisans/`), and direct customer enquiry submission (`app/enquiries/new/`).

---

## 2. Language & Cultural Architecture
- **Default Primary Language:** Kannada (`DEFAULT_LOCALE = "kn"` in `lib/i18n/index.ts#L8`, `<html lang="kn">` in `app/layout.tsx#L74`).
- **Optional Secondary Language:** English (`en`), explicitly switchable via `components/layout/language-selector.tsx` and persisted in `localStorage` + `ks_lang` cookie (`components/providers/language-provider.tsx#L50-L58`).
- **Progressive Regional Language:** Tulu (`tcy`) implemented via recursive merge over Kannada fallback (`lib/i18n/tcy.ts#L11-L63`, 27 explicit keys overridden across `meta`, `languages`, `nav`, `common`, `home`; remaining keys render in Kannada cleanly rather than broken keys).
- **Fonts:** `Noto_Sans_Kannada`, `Plus_Jakarta_Sans`, `Cormorant_Garamond`, `JetBrains_Mono` loaded via `next/font/google` (`app/layout.tsx#L19-L40`).

---

## 3. Repository & Asset Structure Overview
- **`app/`**: Next.js 16 App Router pages (`page.tsx`, `login`, `register/*`, `artisans/*`, `heritage/*`, `enquiries/new`, `dashboard/*`, `offline`) and `18` API route files under `app/api/`. Also contains `manifest.ts`, `icon.png`, `apple-icon.png`, `favicon.ico`.
- **`components/`**: Feature components (`home/`, `artisans/`, `brand/`, `layout/`, `providers/`, `pwa/`, `ui/`, `upload/`, `voice/`).
- **`lib/`**: Database connection & schema (`lib/db/`), Firebase client/admin + RBAC (`lib/auth/`), Zod schemas (`lib/validators/`), regex/rule voice extractor (`lib/voice/`), trilingual dictionaries (`lib/i18n/`), and `utils.ts`.
- **`public/`**: Official logo/emblem (`public/KaushalaSetu_ Heritage Meets Digital Craft.png`, `public/brand/`), PWA icons (`public/icons/`), service worker (`public/sw.js`), 12 editorial journey JPEGs (`public/journey/`), and 5 unused starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
- **`docs/`**: 19 prior phase audit/implementation markdown files (`PROJECT_AUDIT.md`, `ENVIRONMENT_AUDIT.md`, `DESIGN_AUDIT.md`, etc.) plus this `docs/KAUSHALASETU_AUDIT/` suite.

---

## 4. Current Live Database Snapshot (Verified Read-Only Aggregate Counts)
Executed directly against MongoDB database `kaushalasetu` (zero PII or document payloads disclosed):
- `artisans`: **6** total (**4** seeded samples marked `isSample: true`, **2** non-sample artisan records)
- `craftCategories`: **5** active categories
- `users`: **3** registered user records
- `products`: **1** non-sample product record
- `heritageDesigns`: **2** seeded samples (`isSample: true`), **0** user-created records
- `enquiries`: **0** records
- `orders`: **0** records
- `services`: **0** records
- `reviews`: **0** records
- `notifications`: **0** records
