# Phase E — Voice Onboarding Verification & Test Results

## 1. Automated & Deterministic Verification Scope
Unit, extractor, schema, and conversation logic tests are defined and executed in Phase G ([tests/unit/voice-extractor.test.ts](file:///d:/Projects/KAUSHALASETU/tests/unit/voice-extractor.test.ts) and [13_AUTOMATED_TEST_RESULTS.md](file:///d:/Projects/KAUSHALASETU/docs/KAUSHALASETU_UPGRADE/13_AUTOMATED_TEST_RESULTS.md)).
These verify:
- Kannada digit (`೧೫` -> `15`) and Kannada number word (`ಹದಿನೈದು` -> `15`) extraction.
- Ambiguous experience input (`"10 ಅಥವಾ 20 ವರ್ಷ"`) triggers confirmation candidates `[10, 20]` instead of guessing.
- Vague input (`"ಬಹಳ ವರ್ಷಗಳು"`) leaves `experienceYears: undefined` without fabrication.
- Multi-skill Kannada/English answers split cleanly (`Mallige Sara`, `Karimani`, `Kasatali`, custom items).
- Coastal Karnataka town-to-district mapping (`ಉಡುಪಿ`, `ಕುಂದಾಪುರ`, `ಮೂಡುಬಿದಿರೆ`, `ಮಂಗಳೂರು`).
- Unsupported browser detection (`WebSpeechProvider.isSupported() === false`) falls back cleanly without crashes.

## 2. Live Human Kannada Speaker & Physical Device Testing
**Status:** **NOT VERIFIED / HUMAN TESTING REQUIRED**

The following real-world acoustic acceptance criteria cannot be marked passing solely from unit tests or mocked browser events and remain pending live human field testing with at least 5 native Kannada speakers across Android browsers (detailed protocol in [14_REAL_WORLD_USER_TEST_PLAN.md](file:///d:/Projects/KAUSHALASETU/docs/KAUSHALASETU_UPGRADE/14_REAL_WORLD_USER_TEST_PLAN.md)):
- Coastal Kannada (Udupi / Kundapura / Mangaluru) accent recognition accuracy via Chrome Android `kn-IN` Web Speech API.
- Background workshop noise resilience.
- End-to-end completion without developer assistance by artisans unfamiliar with web forms.
