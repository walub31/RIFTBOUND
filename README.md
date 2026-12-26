# RIFTBOUND — Spell Survivors

**Version: 0.17.1**

A single-map, stylized 3D survivors game for browser and PWA. The Cursed Forest now spans a 58-unit playable radius with a deeper outer treeline, expanded ground texture, and three outer biomes.

## Visual direction

RIFTBOUND uses an original, colorful storybook-fantasy direction: oversized readable mages, saturated elemental accents, expressive faces, softer scenery, glowing spell effects, and strong character/background separation. The expanded forest adds a wide treeline, layered foliage, mossy clearings, crystal formations, ruined architecture, a moonwell, and a distant rift gate. The direction takes broad inspiration from the readability, colorful spell chaos, and playful fantasy energy of games such as The Spell Brigade, without copying its characters, artwork, meshes, textures, animation, audio, logos, or UI.

## Current features

- Three playable, fully rigged Adventurers 2.0 GLB heroes: Ignis (Knight), Frost (Mage), and Noctis (Hooded Rogue), each with a distinct animated elemental aura of orbiting fire, ice, or void fragments.
- Each hero uses a 23-joint Rig_Medium skin with textured armor, robes, capes, hoods, helmet, and distinct silhouettes.
- Idle, running, upper-body spellcasting, cheer, and defeat animations are retargeted from the matching KayKit Adventurers 1.0 rig by shared joint names; running continues while spells are cast.
- Expanded Cursed Forest arena from a 43-unit to a 58-unit playable radius, with the old landmark ring preserved and three new outer landmarks: Sunken Causeway, Stormspire, and Ashen Crown.
- Added the optional Rift Convergence world event: defend and stabilize rotating outer portals under escalating enemy pressure to earn a choice of run-only Rift Blessings.
- Added a live directional waypoint inside the Rift event HUD. Its arrow rotates relative to the camera and reports the distance to the active portal; it highlights when the player is within the stabilization circle.
- Added moving canopy wind, firefly motes, coloured wildflowers, luminous mooncap clusters, fallen logs, and localized coloured bounce-light around forest landmarks.
- Upgraded the forest atmosphere, glade shadows, enemy grounding shadows, elite aura motion, layered firebolt projectiles, branching lightning, and rising frost-nova crystals.
- Added three stackable Rift Blessings: Astral Orbit, Echo Pulse, and Soul Bloom, each with three ranks and distinct combat effects.
- Distinct landmarks: Crystal Grove, Ruined Observatory, Moonwell, and the Ancient Rift Gate.
- Camera-relative mobile joystick and keyboard controls, with a steep top-down battlefield camera and a responsive bottom combat HUD.
- Raised, instance-based cobblestone routes connect the central glade with the forest's major landmarks.
- Timed horde formations now arrive from a shared direction in compact packs; enemy population is tuned per device class for mobile performance.
- The HUD now keeps hero identity and mission progress at the top, cooldown abilities and health in the bottom combat dock, and level/XP on the lower experience rail. The layout is prepared for future party members without showing fake multiplayer players.
- A steeper, pulled-back Spell Brigade-inspired top-down gameplay camera with smooth forward look-ahead; fixed azimuth keeps movement directions consistent.
- Player heading follows the glTF +Z forward axis, so the mage visually faces the actual movement direction.
- A run-based skill build with Fire, Storm, and Frost ranks, three elemental evolutions, and three dual-element synergies.
- Level-up card drafts with Common, Rare, Epic, and Legendary choices, family colours, skill rank progress, and evolution unlocks.
- Optional AUTO MOVE mode that steers toward nearby experience crystals while avoiding nearby enemies; manual joystick or keyboard input can override it at any time.
- AUTO MOVE locks onto one experience crystal until it is collected instead of changing targets whenever a new crystal appears.
- Whole-character yaw follows the movement vector with damped turning; automatic attacks do not rotate the character toward enemies.
- Rigged character locomotion and upper-body spellcasting are layered on separate skeleton masks, allowing leg movement to continue during fire, lightning, and frost attacks.
- Attack clips are filtered to upper-body joints; Idle and Running_A are filtered to lower-body joints.
- Procedural forest arena, stylized mage and enemy models, glowing spell effects, and card-based level-ups.
- Persistent Runegold shop, enemy waves, and a multi-phase boss battle.
- English-only game interface, menus, upgrade cards, notifications, and settings.
- PWA update checks on launch, every 15 minutes, and when the app returns to the foreground.
- Manual update check and reload controls in Settings, accessible from the main menu and pause screen.
- KayKit Adventurers 2.0 hero GLBs, the Adventurers 1.0 animation donor, the Forest Nature Pack meshes, textures, and their CC0 licenses are stored in the repository under public/ and SHA-verified by the asset-sync scripts before every build. The pinned source revisions and creator credits remain documented.
- The service worker caches GLB files and forest glTF, binary geometry, and texture assets after download.
- The Cursed Forest uses CC0 KayKit Forest Nature Pack tree, bush, grass, and rock models with a pinned, hash-verified asset-sync build step.
- Production app is published at the project root and mirrored under /dist/ to preserve existing iPhone Home Screen installations.

## Copyright and third-party licenses

Original game code, gameplay logic, interface, and procedural visuals are © 2026 RIFTBOUND. The project includes Babylon.js (Apache License 2.0) and the Google Fonts families DM Sans and Marcellus (SIL Open Font License 1.1). Required notices and license copies are shipped under public/THIRD-PARTY-NOTICES.txt and public/licenses/.

RIFTBOUND is an independent project. It is not affiliated with The Spell Brigade or Spellbreak, and it does not use their original game assets, models, audio, or logos.

## Development

    npm install
    npm run dev
    npm run build
    npm run preview

The playable mages use rigged KayKit GLB assets. The forest is enhanced with authored, textured KayKit tree, bush, grass, and rock models; remaining landmarks, enemy models, and spell effects use a mix of original procedural Babylon.js geometry and original effects. Custom hero and enemy models, audio, and online co-op remain future work.
