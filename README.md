# Serenity Studio

A little world of original, satisfying sensory toys. This is an original browser game collection inspired by the broad ASMR mini-game genre; it uses its own name, visual identity, interface, code and illustrations.

## Features
- 17 interactive toys with distinct pointer-driven interactions.
- Mouse, pen and touch support through Pointer Events.
- Canvas drawing engine with per-toy behavior.
- Optional procedural sound effects using Web Audio (no downloaded audio files).
- Saved favourites, settings and play history using local storage.
- Search and category filters, responsive card layouts and fullscreen play area.
- Reduced-motion preference and optional ambient tone.
- Web app manifest and service worker app-shell caching.

## Run locally
The project uses native JavaScript modules and requires no package installation or build step. Serve the folder over HTTP:

    python -m http.server 8080

Then open http://localhost:8080.

## Publish with GitHub Pages
1. Open repository Settings → Pages.
2. Choose Deploy from a branch.
3. Select branch main and folder /(root), then Save.
4. The project will be served at https://yeoldmutantcarp.github.io/Serenity-Studio/.

## Structure
- index.html — accessible app shell and settings dialog
- styles.css — responsive design system and game room
- src/catalog.js — mini-game metadata
- src/main.js — navigation, preferences and UI wiring
- src/engine.js — canvas renderer and toy interactions
- src/audio.js — procedural sound effects
- src/store.js — local preferences and history
- sw.js — offline app-shell cache
- manifest.webmanifest — installable web-app metadata
- assets/favicon.svg — original app icon

No account, API key, backend or external game API is required. Progress is stored on the current browser/device. Google Fonts are optional; system font fallbacks are provided.
