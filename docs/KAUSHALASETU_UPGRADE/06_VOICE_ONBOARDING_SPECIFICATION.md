# Phase E — Kannada Voice-Assisted Artisan Onboarding Specification

## 1. Design Goal
Enable traditional artisans who may have limited digital familiarity to open `/register/artisan` in Kannada, choose **ಧ್ವನಿಯ ಮೂಲಕ ನೋಂದಣಿ (Register by Voice)**, answer guided one-by-one Kannada questions naturally, inspect & edit recognized transcripts, confirm every detail in a Kannada summary, and upload photographs separately before submitting. Manual entry (**ಕೈಯಾರೆ ನೋಂದಣಿ**) always remains available as an equal first-class option.

---

## 2. Implemented Architecture

| Module | File | Responsibility |
|---|---|---|
| **Onboarding Draft Schema** | [lib/voice/onboarding-schema.ts](file:///d:/Projects/KAUSHALASETU/lib/voice/onboarding-schema.ts) | Defines `ArtisanOnboardingDraft`, `ARTISAN_DRAFT_STORAGE_KEY`, `createEmptyOnboardingDraft()`, and `getMissingOnboardingFields()`. |
| **Speech Provider Abstraction** | [lib/voice/speech-provider.ts](file:///d:/Projects/KAUSHALASETU/lib/voice/speech-provider.ts) | Defines `SpeechProviderInterface` and `WebSpeechProvider` (`kn-IN` & `en-IN`), structured error handling (`unsupported`, `permission-denied`, `no-speech`, `network`), and browser compatibility matrix (`BROWSER_SPEECH_SUPPORT_MATRIX`). Designed so an external server/STT provider can plug in behind the same interface without mandatory paid AI keys. |
| **Field Extractor** | [lib/voice/artisan-field-extractor.ts](file:///d:/Projects/KAUSHALASETU/lib/voice/artisan-field-extractor.ts) | Per-step Kannada/English deterministic extractor sharing digit normalization & canonical patterns with `lib/voice/craft-extractor.ts`. Extracts `displayName`, `location` + Coastal Karnataka `district` mapping, `craftCategories`, `skills`, `servicesOffered`, `experienceYears` (with `experienceAmbiguous` detection when multiple numbers are spoken — never guesses!), and `preferredContactMethod` + phone. |
| **Conversation State Machine** | [lib/voice/onboarding-conversation.ts](file:///d:/Projects/KAUSHALASETU/lib/voice/onboarding-conversation.ts) | Drives the 8 sequential Kannada questions (`ನಿಮ್ಮ ಹೆಸರು ಏನು?` -> `...ಸಂಪರ್ಕಿಸಬೇಕು?`) with craft-adapted prompts for `goldsmith`, `carpentry`, `blacksmith`, `stone-sculpture`, and `other-traditional`. |
| **Guided Voice Assistant UI** | [components/voice/artisan-onboarding-assistant.tsx](file:///d:/Projects/KAUSHALASETU/components/voice/artisan-onboarding-assistant.tsx) | Friendly step-by-step UI with large mic button, listening indicator, quick-tap suggestion chips, inline transcript editor, ambiguous-experience confirmation chips, missing-field follow-up jump links, Kannada review summary, and privacy notice. |
| **Artisan Onboarding Page** | [app/register/artisan/page.tsx](file:///d:/Projects/KAUSHALASETU/app/register/artisan/page.tsx) | Presents Voice vs Manual entry mode selection, auto-persists incomplete draft in `localStorage`, provides separate guided photograph upload step via Cloudinary, and submits deliberately (`confirmBecomeArtisan: true`). |

---

## 3. Browser Speech Technology Evaluation & Privacy Rules

| Environment | Support | Fallback Strategy |
|---|---|---|
| Chrome on Android | Supported (`kn-IN` / `en-IN`, requires internet) | Seamless mic capture + inline editable transcript |
| Chrome / Edge Desktop | Supported (`kn-IN` / `en-IN`, requires internet) | Seamless mic capture + inline editable transcript |
| Safari / iOS | Partial (`webkitSpeechRecognition` varies) | OS keyboard Kannada dictation / manual typing |
| Firefox / Offline / Mic Denied | Unsupported / Denied | Non-blocking warning banner + manual textarea + quick-tap chips |

**Privacy Guarantees Enforced in Code:**
- Microphone activates ONLY after the user taps `Start Voice Registration` and clicks the microphone button.
- Recording stops immediately on Stop, question advance, mode switch, or page unmount (`provider.stop()`).
- Zero raw audio is uploaded or stored on backend servers; only user-reviewed text fields are submitted on confirmation.
- Ambiguous numbers (`"10 ಅಥವಾ 20"`) and missing details are never silently invented.
