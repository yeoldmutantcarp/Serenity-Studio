# Serenity Studio — Realism Edition

A tactile browser collection of original sensory toys, rebuilt as a real-time 3D product studio. The experience uses original models, generated material maps, studio lighting, custom interactions and a selectable finish library. It is not affiliated with CrazyGames.

## Visual technology

- Three.js r187 / WebGL 2 for the real-time scene renderer.
- MeshPhysicalMaterial surfaces with clearcoat, transmission, IOR, sheen, iridescence, anisotropy and environment response.
- Locally generated colour, roughness, normal and height textures. No stock art or copied game assets.
- A generated studio environment, warm key light, cool fill light, edge lighting, shadow mapping, ACES filmic tone mapping and product-style backdrop.
- Original 3D models for each toy: translucent bubble domes, moulded silicone boards, sculpted keycaps, a glossy deformable slime body, beveled soap, sculptable sand, velvet fibres, foam bubbles, a zen tray, glass sorting beads, paint pots, ceramic tiles, botanical leaves, a fidget spinner, a miniature car and a faceted crystal.
- Camera orbit and zoom, raycast picking, drag/drop, press animations, surface strokes and per-toy interaction rules.
- A classic canvas renderer remains available as a fallback if WebGL or the Three.js CDN cannot initialize.

## The material finish library

The finish library contains 408 individually named physical material recipes: 24 finishes for each of the 17 toys. Each recipe stores 28 rendering parameters, including base colour, roughness, metalness, clearcoat, transmission, thickness, index of refraction, sheen, iridescence, anisotropy, microtexture, bump amplitude, attenuation and environment intensity.

Those recipes are source code used by the renderer, not filler lines or generated blank lines. They can be previewed in the play room using the Finish control.

## Games

1. Bubble wrap
2. Rainbow pop-it
3. Button board
4. Mechanical keyboard
5. Cloud slime
6. Soap carving
7. Kinetic sand
8. Carpet brush
9. Cloud foam
10. Zen garden
11. Bead sort
12. Paint pour
13. Tiny mosaic
14. Leaf press
15. Fidget spinner
16. Little car wash
17. Crystal polish

## Controls

- Tap/click a tactile object to press, pop or select it.
- Drag beads to matching bowls; move stones and leaves; move the sponge and rake.
- Drag across surfaces to rake sand, carve soap, paint a canvas or polish an object.
- Mouse wheel zooms the 3D view.
- Right mouse drag or Shift + drag orbits the product camera.
- Finish cycles through 24 material looks for the current toy.
- Quality cycles Ultra, High and Performance render settings.
- Sound, favorites, preferences and history remain local to the current browser.

## Project layout

- index.html — semantic app shell and Three.js import map
- styles.css — responsive studio interface and illustrated toy shelf
- src/catalog.js — the 17 toy descriptions and category data
- src/main.js — application state, navigation and fallback wiring
- src/engine.js — classic canvas fallback renderer
- src/audio.js — procedural Web Audio effects
- src/store.js — local settings, favorites and play history
- src/renderer/realism-engine.js — WebGL renderer, camera and scene lifecycle
- src/renderer/lighting-rig.js — studio environment, light rig and floor
- src/renderer/material-lab.js — procedural physical material maps
- src/renderer/geometry-lab.js — reusable sculpted geometry
- src/renderer/toy-foundry.js — 17 original toy models
- src/renderer/interaction-controller.js — raycasting, drag and surface interactions
- src/renderer/finish-library.js — material recipe index
- src/renderer/finishes/ — 17 toy-specific material recipe modules
- sw.js — same-origin offline app-shell cache
- manifest.webmanifest — web app metadata
- assets/favicon.svg — original app icon

## Run locally

The application uses browser JavaScript modules and does not require a build tool. Serve the folder over HTTP:

    python -m http.server 8080

Then open http://localhost:8080. Three.js r187 is loaded from jsDelivr for the 3D renderer; if the external module cannot be loaded, the app falls back to the local canvas engine.

## GitHub Pages

The repository is configured for GitHub Pages from branch main, directory root:

- Repository: https://github.com/yeoldmutantcarp/Serenity-Studio
- Published site: https://yeoldmutantcarp.github.io/Serenity-Studio/

For a manual settings check, open Settings → Pages and verify main with root.

## Performance

The 3D room supports Ultra, High and Performance presets. Ultra uses soft shadows and a higher device pixel ratio; Performance reduces the pixel ratio and disables shadow-map rendering. The renderer caps device pixel ratio to reduce GPU memory pressure. The project intentionally keeps the fallback canvas renderer for machines without WebGL.

## Privacy and storage

No account, API key or backend service is required. Favorites and preferences are stored in the current browser's local storage. Sound is synthesized locally with the Web Audio API. No microphone or camera permissions are requested.
