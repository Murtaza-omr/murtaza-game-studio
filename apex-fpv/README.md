# APEX FPV: Canyon & Night Oasis Rescue

Real FPV drone rescue game — **MURTAZA GAME STUDIO**
**DEVELOPED BY MURTAZA** · المطور مرتضى / Developer Mortada · @hd34 · +17633422732 · +447576061496

Play: https://murtaza-omr.github.io/murtaza-game-studio/apex-fpv/

## Phase 2 (v2.0)
- **Two selectable maps** from the menu: 🌄 Sunset Canyon (river gates, village medkit, cliff climber) and 🌙 Night Oasis (moonlit lake, camp supply crate, watchtower traveler, stronger wind, fireflies, campfire).
- **Procedural glTF drone** generated in code at runtime (no external assets): carbon plates, arms, motor bells, 3-blade props with guards, FPV camera + lens, strapped battery, antennas, GPS puck, LEDs, landing legs — 109 named parts, parsed with GLTFLoader.
- **Real LOD**: obstacles/decor are THREE.LOD (high/mid/low by distance); palms and ground scatter are distance-partitioned InstancedMesh (near full fronds / mid crown / far culled).
- PBR + PMREM environment, PCFSoft shadows, bloom + cinematic grade, particles, glass HUD with heading/VSI, 4 cameras (FPV/chase/top/orbit), layered WebAudio (night crickets on the oasis), adaptive quality with pixel-ratio cap for mobile.
- ANGLE (self-leveling) and ACRO (free rates) flight modes, Mode-2 dual touch sticks + BOOST, keyboard support, Arabic/English.

## Controls
- Touch: left stick throttle/yaw, right stick pitch/roll, BOOST button.
- Keyboard: W/S pitch · A/D roll · Q/E yaw · R/F throttle · Space boost · C camera · X mode · 1/2/N map (menu) · P pause · L language · M sound.

## Tests
- `node test-logic.js` — pure-logic bot flies the full mission on both maps (multiple seeds, ANGLE + ACRO) plus unit/static checks.
- `node test-browser.js` — headless Chromium 390×844 gameplay, map switching, glTF/LOD checks, screenshots, clean console.

All models/textures are procedural (generated in code) — no third-party assets.
