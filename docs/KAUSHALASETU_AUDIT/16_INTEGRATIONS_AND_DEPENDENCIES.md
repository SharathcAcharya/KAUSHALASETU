# 16 — Integrations and Dependencies

## 1. External Service Integrations

| Service | SDK / Integration Method | Env Keys Required | Verification Status | Operational Risks |
|---|---|---|---|---|
| **Firebase Authentication** | `firebase@^13.4.0` (client) + `firebase-admin@^14.5.1` (server `verifyIdToken(token, true)`) | `NEXT_PUBLIC_FIREBASE_*` (`6` keys) + `FIREBASE_ADMIN_*` (`3` keys) | Locally configured (`isFirebaseAdminConfigured: true`); **BROKEN on live Vercel** (all importing API routes return HTTP `500` empty body) | Private key newline escaping (`\\n`), Vercel runtime compatibility / `serverExternalPackages`, authorized OAuth domain whitelist (`kaushalasetu.vercel.app`) unverified without Firebase Console. |
| **MongoDB Atlas** | `mongodb@^7.10.0` with `dns.setServers(["8.8.8.8","1.1.1.1"])` SRV fallback | `MONGODB_URI`, `MONGODB_DB` (`kaushalasetu`) | **VERIFIED** locally (`10` collections, indexes active) & via live `/api/categories` (`200`, `isFallback: false`) | Local ISPs/Windows networks may block SRV queries (mitigated in code); Atlas IP allowlist (`0.0.0.0/0` for Vercel dynamic IPs) inferred working from live `/api/categories`. |
| **Cloudinary Media API** | `cloudinary@^2.11.0` (`uploader.upload_stream` in `/api/upload`, `api_sign_request` in `/api/upload/sign`) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | **PING VERIFIED** (`cloudinary.api.ping()` = `ok`); end-to-end stream upload not executed in this audit | Requires full Programmable Media API key (restricted DAM keys fail `403`); orphaned assets accumulate if users discard forms after uploading. |
| **Vercel Analytics & Speed Insights** | `@vercel/analytics@^2.0.1`, `@vercel/speed-insights@^2.1.1` | None | Code integrated in `app/layout.tsx#L89-L90`; **absent from live `/` HTML** (`_vercel/*` false) | Live deployment stale vs `82ad922` OR Vercel project toggles disabled (`NOT VERIFIED / EXTERNAL ACCESS REQUIRED`). |
| **Web Speech API** | Browser `SpeechRecognition` / `webkitSpeechRecognition` | None (browser API + `Permissions-Policy: microphone=(self)`) | Implemented with manual fallback (`KannadaVoiceInput`, `SmartVoiceAssistant`) | Unsupported in Firefox/some iOS WebViews; Kannada ASR quality varies by browser/OS engine. |
| **Google Fonts (`next/font/google`)** | `Noto_Sans_Kannada`, `Plus_Jakarta_Sans`, `Cormorant_Garamond`, `JetBrains_Mono` | None | Loaded at build/runtime | Requires build-time or CDN font availability. |

---

## 2. Dependency Audit & Cleanup Candidates
1. **Remove Unused Dependencies:** `three@^0.187.0` and `@types/three@^0.187.0` (`package.json#L12,L26`) add install weight and TypeScript type overhead with **zero imports**.
2. **Remediate `firebase` Audit Alerts:** `npm audit --omit=dev` reports **4 High vulnerabilities** via `@grpc/grpc-js` (`@firebase/firestore`), even though Firestore is unused. Consider upgrading `firebase` or checking modular auth-only packaging if supported.
3. **Unify Lockfiles:** Repo uses `package-lock.json` alongside `pnpm-workspace.yaml` + `"packageManager": "pnpm@11.7.0"`; standardize on one package manager cleanly to prevent Vercel CI mismatch.
4. **Remove Unused Starter SVGs:** `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`.
