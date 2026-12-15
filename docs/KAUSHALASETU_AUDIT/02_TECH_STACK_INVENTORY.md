# 02 — Technology Stack Inventory

Source verified from `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `app/globals.css`, `app/layout.tsx`, `public/sw.js`, and `app/manifest.ts`.

## 1. Technology Inventory Table

| Technology | Version | Purpose | Where Used | Status |
|---|---|---|---|---|
| **Next.js (App Router + Turbopack)** | `16.5.0` | Full-stack framework, SSR/CSR routing, API route handlers | `app/`, `next.config.ts` | **IMPLEMENTED AND VERIFIED** (local); **BROKEN / ERROR DETECTED** on live `/api/*` |
| **React & React DOM** | `19.3.1` | Component UI & client hooks | `app/`, `components/` | **IMPLEMENTED AND VERIFIED** |
| **TypeScript** | `^5` (strict) | Static type safety (`@/*` alias) | `tsconfig.json`, all `.ts/.tsx` | **IMPLEMENTED AND VERIFIED** (`tsc --noEmit` exit `0`) |
| **Tailwind CSS + `@tailwindcss/turbopack`** | `4.3.3` | Utility styling and CSS custom design tokens | `app/globals.css`, `next.config.ts#L36-L42` | **IMPLEMENTED AND VERIFIED** |
| **class-variance-authority, clsx, tailwind-merge** | `^0.7.1`, `^2.1.1`, `^3.7.3` | Variant-driven UI primitives (hand-authored shadcn-style primitives) | `components/ui/*`, `lib/utils.ts` | **IMPLEMENTED AND VERIFIED** |
| **Lucide React** | `^1.89.0` | UI iconography | Across pages & components | **IMPLEMENTED AND VERIFIED** |
| **Zod** | `^4.6.7` | Request payload validation schemas | `lib/validators/schemas.ts`, API routes | **IMPLEMENTED AND VERIFIED** |
| **MongoDB Node.js Driver** | `^7.10.0` | MongoDB Atlas persistence, indexing, pooling, DNS SRV fallback | `lib/db/mongodb.ts`, `lib/db/collections.ts` | **IMPLEMENTED AND VERIFIED** (10 collections, 15+ indexes) |
| **Firebase Client SDK** | `^13.4.0` | Google OAuth popup, Email/Password auth, password reset, ID tokens | `lib/auth/firebase-client.ts`, `components/providers/auth-provider.tsx` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** (interactive flow untested here) |
| **Firebase Admin SDK** | `^14.5.1` | Server-side `verifyIdToken(token, true)` | `lib/auth/firebase-admin.ts`, `lib/auth/server.ts`, `app/api/auth/session/route.ts` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** locally; **BROKEN / ERROR DETECTED** on live Vercel (`500` on all importing routes) |
| **Cloudinary SDK (`v2`)** | `^2.11.0` | Server-side stream upload & upload signature helper | `app/api/upload/route.ts`, `app/api/upload/sign/route.ts` | **PARTIALLY VERIFIED** (`cloudinary.api.ping()` = `ok`; multipart upload runtime E2E unverified in this audit) |
| **Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)** | Browser Native | Kannada (`kn-IN`) & English (`en-IN`) dictation + regex extraction | `components/voice/kannada-voice-input.tsx`, `components/voice/smart-voice-assistant.tsx`, `lib/voice/craft-extractor.ts` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** (browser/mic dependent) |
| **@vercel/analytics** | `^2.0.1` | Global visitor & pageview analytics | `app/layout.tsx#L16,L89` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** (absent from live `/` HTML at time of probe) |
| **@vercel/speed-insights** | `^2.1.1` | Global Core Web Vitals telemetry | `app/layout.tsx#L17,L90` | **IMPLEMENTED BUT NOT FUNCTIONALLY VERIFIED** (absent from live `/` HTML at time of probe) |
| **Next.js Metadata Manifest & Custom SW** | Built-in | Installable PWA manifest, offline fallback, static cache | `app/manifest.ts`, `public/sw.js`, `components/pwa/*` | **IMPLEMENTED AND VERIFIED** (live `/manifest.webmanifest` & `/sw.js` return HTTP `200`) |
| **Three.js & `@types/three`** | `^0.187.0` | Declared in `package.json`, zero imports anywhere in codebase | `package.json#L12,L26` | **UNUSED / ORPHANED DEPENDENCY** |
| **ESLint + `eslint-config-next`** | `^10`, `16.5.0` | Code quality linting (`npm run lint`) | `eslint.config.mjs` | **IMPLEMENTED AND VERIFIED** (exit `0`) |
| **AI / LLM External APIs** | None | Core app runs strictly without AI API keys | `lib/voice/craft-extractor.ts` (deterministic regex) | **NOT USED (BY DESIGN)** |
| **Automated Test Framework** | None | Unit, integration, E2E testing | None | **NOT IMPLEMENTED** |

---

## 2. Dependency Hygiene & Security Audit Findings

1. **Unnecessary / Unused Dependencies:** `three` (`^0.187.0`) and `@types/three` (`^0.187.0`) remain in `package.json` (`#L12`, `#L26`) even though 0 files import `"three"` (verified via codebase grep). All craft journeys now use raster photography (`public/journey/*`).
2. **Production Vulnerability Scan (`npm audit --omit=dev`, verified):**
   - **Critical:** `0`
   - **High:** `4` — rooted in `@grpc/grpc-js` (certificate/authContext & handler error message leaks) via transitive `@firebase/firestore` and `@firebase/firestore-compat` inside `firebase@^13.4.0` (despite the app using only `firebase/auth`).
   - **Moderate / Low / Info:** `0`
3. **Middleware / Proxy Absence:** Neither `middleware.ts` nor Next.js 16 `proxy.ts` exists; protected dashboard routes redirect or render auth-required states on the client rather than edge/server-side.
4. **In-Memory Rate Limiter on Serverless (`lib/utils.ts#L47-L73`):** `rateLimitStore` uses a per-process `Map`, which resets across serverless cold starts and instances on Vercel.
5. **No `pnpm` vs `npm` Lockfile Alignment:** `pnpm-workspace.yaml` (`sharp: false`, `unrs-resolver: false`) coexists with `package-lock.json` (`packageManager: "pnpm@11.7.0"` in `package.json#L39`), while `pnpm-lock.yaml` is absent.
