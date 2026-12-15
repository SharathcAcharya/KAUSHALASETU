# Phase D — Translation Glossary (`05_KANNADA_TRANSLATION_GLOSSARY.md`)

See [KANNADA_TRANSLATION_GLOSSARY.md](file:///d:/Projects/KAUSHALASETU/docs/KAUSHALASETU_UPGRADE/KANNADA_TRANSLATION_GLOSSARY.md) in this directory for the master glossary table.

## Core Terminology Conventions Used Across Code (`lib/i18n/kn.ts`)
- **Primary Everyday Terms:** `ನೋಂದಣಿ`, `ಕುಶಲಕರ್ಮಿ`, `ಅನುಭವ`, `ಕೌಶಲ್ಯಗಳು`, `ಸೇವೆಗಳು`, `ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ`, `ಸಲ್ಲಿಸಿ`, `ಉಳಿಸಿ`, `ವಿಚಾರಣೆ`, `ಆರ್ಡರ್`, `ಖಾಸಗಿ`, `ಪರಂಪರೆ`, `ಧ್ವನಿ ಸಹಾಯ`.
- **Tulu Policy (`lib/i18n/tcy.ts`):** Only explicitly reviewed Tulu terms (`ಮುಖಪುಟ`, `ಕುಶಲಕರ್ಮಿಲು`, `ನಾಡ್‌ಲೆ`, `ಒರಿಪಾಲೆ`, `ಕಡಪುಲೆ`, etc.) are active; all remaining labels fall back deterministically to Kannada (`kn`) with a visible informational note in the footer and voice assistant.
- **Human Sign-Off:** Pending formal review with native Kannada and Tulu speakers during real-world user testing (`14_REAL_WORLD_USER_TEST_PLAN.md`).
