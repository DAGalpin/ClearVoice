# ClearVoice — Tablet Communication Helper

**Live App (Android Chrome Tablet PWA):** https://dagalpin.github.io/ClearVoice/

An offline-first **Android Chrome tablet Progressive Web App (PWA)** designed to help **elderly users with acquired or progressive motor and speech conditions** (e.g., stroke, Parkinson's, ALS, post-ICU weakness, arthritis) communicate basic intent in English with minimal physical effort.

## Key Capabilities

- **Large-Target Tree Mode (`BIG TREE` — Default) & 1-Tap Basic Intent (`ALL PHRASES`)**
  - Always-visible oversized urgent anchor strip (`YES`, `NO`, `HELP`, `WAIT`, `CALL BELL` warm two-tone chime), positionable to **Top, Bottom, Left, or Right** for stroke hemiparesis / one-sided reach.
  - **Big Tree Mode**: Presents all options beyond the basic anchors as a forgiving **2×2 category tree** (only 4 giant touch targets per screen) with giant `← BACK` and `ALL TOPICS` buttons and paginated `MY PHRASES`.
  - **Per-Box Maximum-Legibility Auto-Fit Typography**: Every button dynamically scales its own English label as large as possible inside its box without mid-word breaks, prioritizing legibility over uniform text size.
  - Full 12-tile **All Phrases** view, interactive **Pain Scale (1–10) & Body Location Helper**, **Simple 4-Button Low-Energy Mode**, and **Full-Screen Listener Display (`SHOW BIG`)** with **180° Flip**.
- **Core Word Sentence Builder (`BUILD SENTENCE`)**
  - Fixed 6×4 English core-vocabulary grid (Modified Fitzgerald Key subtle color cues + WCAG AAA dark-ink contrast) with **in-place word masking** so muscle memory never shifts.
  - Contextual next-word suggestions above the grid.
- **Scanning & Direct-Touch Keyboard (`KEYBOARD`)**
  - Toggle between **AEIOU Frequency-Optimized Scanning Layout** (cuts scanning effort nearly in half) and **Large-Key QWERTY**.
  - Offline English word prediction (curated elderly/medical lexicon + locally learned recent words).
  - Built-in **Row-Column Auto-Scan** and **2-Switch Step-Scan** supporting bottom touch paddles, optional **Whole-Screen Tap-as-Switch**, and external Bluetooth assistive switches (`Space`, `Enter`, `ArrowRight`, `1`, `2`).
- **Direct-Touch Motor Accommodations**
  - **Release to Select** (WCAG 2.5.2 pointer cancellation), **Slide to Select** (explore-by-touch + optional soft spoken preview + lift to speak), and **Hold to Confirm** (configurable 200–2000 ms dwell with **dry-skin contact-drop grace**).
  - **Tremor Repeat Lockout (Debounce)**, **Dead-Space Gutters** (8/14/22 px), and customizable **Physical Keyguard Margins**.
- **Android Chrome Hardening & Open Portability**
  - Offline-first Service Worker + `localStorage`/IndexedDB persistence, Android Screen Wake Lock API, hardened Web Speech API (`voiceschanged`, `en_US` normalization, slower default 0.88× speech rate), and **Open Board Format (`.obf`)** import/export.
  - Protected **Caregiver Settings** (Hold-to-Open + optional 4-digit PIN) with an integrated Android App Pinning setup guide.

## Running Locally

Because ClearVoice uses zero-dependency HTML5, ES Modules, and Vanilla CSS, it runs directly from any static web server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in Chrome (or open via your local network IP / HTTPS host on an Android tablet in **Google Chrome** and choose **Add to Home screen -> Install** for fullscreen offline PWA mode).
