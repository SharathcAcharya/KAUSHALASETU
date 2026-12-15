# 18 — Product Maturity Assessment

## Scoring Methodology (0 to 5 Scale)
- **0** = Not Implemented
- **1** = Mockup / UI Only or Broken Prototype
- **2** = Early Prototype (core paths exist, major workflow/deployment gaps)
- **3** = Functional Working Prototype (usable locally E2E with known medium gaps)
- **4** = Pilot-Ready / Production-Minded (automated tests, deployed & stable, minor polish left)
- **5** = Mature Production System (battle-tested, monitored, accessible, full CI/CD & compliance)

| # | Evaluation Category | Score (0–5) | Justification Grounded in Audit Evidence |
|---|---|---|---|
| 1 | **Product Clarity & Cultural Fit** | **4.0** | Strong domain alignment with Coastal Karnataka crafts, privacy-first archival philosophy, Kannada-first default (`kn`), progressive `tcy`, and zero-AI voice drafting. |
| 2 | **Frontend Visual Craft & Responsive UX** | **3.5** | Editorial homepage, viewport-calibrated hero (`100svh - header`), and genuine craft photography look cohesive; secondary pages mix legacy `#1c2536` palette colors. |
| 3 | **Multilingual / i18n Execution** | **3.5** | Comprehensive `kn` & `en` (`522` lines each) + safe `tcy` Kannada fallback (`27` overrides); deducts for inline ternaries & hardcoded English `"Email *"`, `"yrs"`, `"photos"`. |
| 4 | **Public Discovery & Storytelling** | **3.0** | Interactive 5-stage Goldsmith & Woodcraft journeys + Woodcraft Services + Directory work well locally, **severely impacted on live Vercel (`500` API errors)**. |
| 5 | **Authentication & Session Sync** | **2.5** | Solid Firebase ID token verification & hydration-safe 3-state `AuthProvider` locally; interactive flows unexecuted here and **broken on live Vercel (`/api/auth/session` `500`)**. |
| 6 | **RBAC & Authorization Security** | **3.0** | Strict server-side `verifyRequestAuth(req, roles)` checks on endpoints (`401`/`403` verified locally); gaps in `/dashboard/artisan` role guard, `heritage/[id]` coordinator scope, and public `contactPreferences`. |
| 7 | **Database Schema & Persistence** | **3.0** | Real 10-collection MongoDB Atlas schema + 15+ active indexes + DNS SRV fallback; 3 collections (`services`, `reviews`, `notifications`) unused/incomplete; `orders.customerId` unlinked in artisan UI. |
| 8 | **Backend API Completeness & Live Stability** | **2.0** | Well-structured Zod + error envelopes locally (`200`/`400`/`401`), **but live `https://kaushalasetu.vercel.app/` returns HTTP `500` on 9 probed APIs**. |
| 9 | **Digital Heritage Vault & Privacy Controls** | **2.5** | Strong server privacy locks (`containsSensitiveInfo` default `true`), **missing private/draft management UI for artisans & coordinators, redaction canvas, and multi-photo create UI**. |
| 10 | **Media Upload & Storage Pipeline** | **3.0** | Server-side Cloudinary streaming with magic-byte checks + folder RBAC (`ping` = `ok`); unauthenticated registration/enquiry image gap & orphaned asset cleanup missing. |
| 11 | **Voice-Assisted Craft Data Entry** | **3.0** | Thoughtful non-AI `kn-IN`/`en-IN` Web Speech + regex extractor (`yearsExperience` never fabricated); browser-dependent and unverified in live microphone run. |
| 12 | **Enquiry-to-Order Workflow** | **2.0** | Enquiries create & update cleanly, **but order creation fails to link `enquiryId`/`customerId`, preventing customers from tracking artisan-created orders**. |
| 13 | **Admin & Coordinator Operations** | **2.5** | Admin user/artisan governance & seed toggle implemented cleanly; coordinator dashboard cannot assist/edit assigned artisan profiles or view private heritage drafts cleanly. |
| 14 | **Accessibility (WCAG / Keyboard / Screen Reader)** | **2.0** | Good touch target sizes (`44px`), reduced-motion media query, ARIA live voice bar; missing `<label htmlFor>` bindings across forms, lightbox focus trap, and skip link. |
| 15 | **PWA & Offline Capabilities** | **3.0** | Valid `/manifest.webmanifest`, `/offline`, and non-poisoning `sw.js` verified HTTP `200` on live; install & offline E2E unverified in Lighthouse/mobile browser. |
| 16 | **SEO, Metadata & Performance Optimization** | **1.5** | `404` on `/robots.txt` and `/sitemap.xml`, all dynamic routes `"use client"` (poor crawler content), `2 MB` OG PNG, `12.6 MB` raw public assets, raw `<img>` tags. |
| 17 | **Observability, Analytics & Monitoring** | **1.5** | `@vercel/analytics` and `@vercel/speed-insights` added in commit `82ad922`, **absent on live `/` HTML**, no structured server error logging (`console.error` absent in catch blocks). |
| 18 | **Automated Testing & QA Rigor** | **1.0** | ESLint and TypeScript strict typecheck pass cleanly (`exit 0`), **zero unit, API integration, or E2E automated tests exist**. |

**Overall Weighted Average Maturity:** **2.5 / 5.0** *(Early-to-Mid Working Prototype — strong architectural skeleton locally, blocked from pilot deployment until live Vercel 500s, order linkage, heritage draft management UI, and baseline tests are resolved).*
