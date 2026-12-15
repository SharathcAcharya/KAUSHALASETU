# Phase G — Real-World Kannada User Test Plan (`14_REAL_WORLD_USER_TEST_PLAN.md`)

**Execution Status:** **NOT EXECUTED / HUMAN FIELD TESTING REQUIRED**  
Automated Playwright/Vitest checks verify software behavior and fallback logic cleanly, **not** human spoken Kannada accuracy across rural/coastal accents. Do not mark real-world voice validation PASS until completed below.

---

## 1. Participant & Device Protocol
- **Participants:** Minimum `5` Kannada-speaking testers (mix of traditional craft artisans and everyday Kannada speakers with varied smartphone familiarity — e.g. goldsmith, carpenter, metalworker, home user).
- **Test Environment:** Dedicated **staging/test environment** pointing to a non-production database + test Firebase accounts (never production data!).
- **Devices & Browsers:**
  1. Android budget/midrange phone using **Chrome for Android** (`kn-IN` Web Speech test).
  2. Desktop / laptop **Chrome or Edge** (`kn-IN` & `en-IN`).
  3. Optional iPhone Safari or Firefox Android (explicitly verifying graceful manual typing fallback).

---

## 2. Unassisted Observation Checklist (12 Criteria)
1. Can the user understand the KaushalaSetu homepage headline and purpose in Kannada?
2. Can they locate **ಕುಶಲಕರ್ಮಿಯಾಗಿ ನೋಂದಾಯಿಸಿ** without help?
3. Do they keep Kannada (`ಕನ್ನಡ`) or switch intentionally?
4. Do they understand the Voice vs Manual choice (`ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ` vs `ಕೈಯಾರೆ ನೋಂದಣಿ`)?
5. Do they understand microphone permission & privacy notice?
6. Can they answer the 8 guided questions naturally without reading a script?
7. Does `kn-IN` transcription capture town names (`ಉಡುಪಿ`, `ಕುಂದಾಪುರ`, etc.), craft skills, and numbers accurately?
8. When recognition mishears a word or offers `10 vs 20` confirmation chips, can they edit/fix it easily?
9. Do they understand the final Kannada review summary screen before submission?
10. Can they select & upload a profile or craft photo from the gallery separately?
11. After submitting, do they understand the `Pending Approval` banner and next steps on `/dashboard/artisan`?
12. Did they complete the flow without developer intervention?

---

## 3. Results Log Template (To Be Filled During Live Pilot Session)

| Participant ID | Device / Browser | Craft Specialty | Voice Completion? | Recognized Errors Observed | Photo Upload? | Completed Without Help? | Notes |
|---|---|---|---|---|---|---|---|
| P1 | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P2 | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P3 | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P4 | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P5 | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
