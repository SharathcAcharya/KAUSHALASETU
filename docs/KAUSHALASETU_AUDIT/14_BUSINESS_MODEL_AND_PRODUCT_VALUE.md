# 14 — Business Model & Product Value Assessment

*(Strictly grounded in actual implemented software capabilities — no fabricated user counts, revenue, surveys, or testimonials.)*

## 1. Real Problem Solved & Target Ecosystem
- **Core Problem Addressed:** Traditional rural & semi-urban craftspeople (starting with Coastal Karnataka goldsmiths, woodworkers, blacksmiths, and stone sculptors) often operate offline via handwritten pattern/order notebooks with limited digital visibility, face language barriers on English-only marketplaces, and risk losing historical motifs when family notebooks deteriorate or contain sensitive client financial notes.
- **Three Value Loops Present in Software:**
  1. **Digital Identity & Discovery:** Kannada-first profiles highlighting diverse skills, custom/repair services, products, and district search (`app/artisans/`).
  2. **Customer & Retailer Lead Funnel:** Direct zero-middleman enquiries (`app/enquiries/new`) with Kannada voice dictation and reference tracking (`KS-ENQ-XXXXX`), plus dedicated `"retailer"` account classification for B2B buyers (`app/register/customer/page.tsx#L35`).
  3. **Consent-Gated Heritage Archival:** Digitising traditional sketches and wooden motifs while protecting historical customer privacy (`containsSensitiveInfo` redaction lock prior to publication).

---

## 2. Competitive Differentiators Observed in the Codebase
1. **Kannada-First + Progressive Tulu Architecture:** Built around regional Kannada (`kn` default) rather than bolted-on translation widgets (`lib/i18n/`).
2. **Non-AI Zero-Cost Voice Drafting:** Uses browser Web Speech API (`kn-IN` / `en-IN`) + deterministic keyword/numeral extraction (`lib/voice/craft-extractor.ts`), avoiding recurring LLM API bills or hallucinations (`yearsExperience` is only populated when an explicit digit appears).
3. **Privacy-Locked Heritage Vault:** Unlike generic gallery uploads, vault records enforce `private` + `sensitive` defaults on the server (`app/api/heritage/route.ts#L152-L159`), differentiating archival preservation from standard e-commerce listings.
4. **Coordinator Assisted Onboarding Model:** Designed for field coordinators (`coordinator` role) to support less tech-literate artisans (`managedByCoordinatorId` scoping across APIs).

---

## 3. Product-Market & Commercial Gaps for Pilot Readiness
- **No Monetization / Fee / Subscription Mechanics Implemented:** Zero payment gateways, making-charge calculators, or subscription billing exist (`t.orders.noPaymentNotice` explicitly notes off-platform payment).
- **Incomplete Closed-Loop Customer Experience:**
  - Because `ArtisanDashboardPage` creates orders without `customerId`/`enquiryId`, customers cannot actually track orders created by artisans in `/dashboard/customer`.
  - No customer review/rating flow exists despite `reviews` collection schema (`lib/db/collections.ts#L181`).
  - No email/WhatsApp/push notification delivery exists when enquiries arrive (`notifications` collection is write-only in `POST /api/enquiries` with `0` reader UI/API).
- **Weak Coordinator Self-Service:** Field coordinators cannot register or edit their assigned artisans' full profiles or products from `/dashboard/coordinator` (UI only lists artisans and enquiries; `targetArtisanId` in `POST /api/artisans` has no coordinator edit screen).
- **Empty Real Heritage Dataset:** MongoDB currently contains `0` non-sample heritage records (`2` sample records) and `0` enquiries/orders (`6` artisans total, `4` sample + `2` non-sample), demonstrating that production traction and real craftsperson onboarding have not yet scaled beyond initial test accounts.
