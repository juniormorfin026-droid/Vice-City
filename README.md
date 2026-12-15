# VICE CITY ENGINE — 3D desktop browser game starter

An original open-world 3D game prototype built with JavaScript and Three.js. It does not reproduce GTA 6 or include Rockstar-owned missions, characters, dialogue, maps, models, or other assets.

## Requirements
- Node.js 20 or newer
- A modern desktop browser with WebGL support
- Internet access for the first `npm install` (downloads Three.js and Vite)

## Start the project
1. Extract `VICE_CITY_ENGINE.zip`.
2. Open the extracted `VICE_CITY_ENGINE` folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite (usually `http://localhost:5173`).

## Tests and production build
- `npm test` runs the automated Node.js unit tests.
- `npm run build` creates an optimized production build in `dist/`.
- `npm run preview` serves the production build locally.

## Controls
- Click inside the game to capture the mouse.
- WASD: move / drive
- Mouse: look around
- Shift: sprint
- Space: jump
- F: enter or exit the red coupe when nearby
- Escape: pause / resume

## Included prototype systems
- Procedural low-poly city blocks, roads and palm props
- Third-person camera and player movement
- Basic drivable vehicle interaction
- Original two-step starter mission
- Objective markers and progress UI
- Minimap, health/stamina display, world clock
- Day/night lighting cycle
- Browser-local save/load and reset
- Graphics quality setting
- Automated tests for mission progression, time formatting, clamping and save validation

## Current limitations
This is a playable prototype foundation, not a finished open-world commercial game. It does not yet include traffic simulation, pedestrian AI, combat, interiors, voice acting, cinematic missions, advanced vehicle physics, world streaming, multiplayer, or a full save migration system. The city and mission are procedural placeholders intended for extension.

## QA checklist
1. Run `npm test`; all tests should pass.
2. Run `npm run build`; confirm no build errors.
3. Start `npm run dev` and open the game in a WebGL-capable browser.
4. Verify keyboard controls, mouse capture, pause/resume, mission objectives, vehicle entry/exit, save/load and reset.
5. Test at multiple resolutions and quality levels.
6. Check browser DevTools Console for runtime errors.
7. Profile GPU, draw calls, memory and frame time before adding large content.
