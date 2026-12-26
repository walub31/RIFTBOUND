# RIFTBOUND — Spell Survivors

**Version: 0.7.0**

A single-map, stylized 3D survivors game for browser and PWA. The Cursed Forest is now a much larger playable realm with several distinct landmarks.

## Visual direction

RIFTBOUND uses an original, colorful storybook-fantasy direction: oversized readable mages, saturated elemental accents, expressive faces, softer scenery, glowing spell effects, and strong character/background separation. The expanded forest adds a wide treeline, layered foliage, mossy clearings, crystal formations, ruined architecture, a moonwell, and a distant rift gate. The direction takes broad inspiration from the readability, colorful spell chaos, and playful fantasy energy of games such as The Spell Brigade, without copying its characters, artwork, meshes, textures, animation, audio, logos, or UI.

## Current features

- Three playable, fully rigged GLB mages: Ignis (Knight), Frost (Mage), and Noctis (Hooded Rogue).
- Each character uses a 41-joint skinned rig and imported Idle, Running, spellcasting, hit, cheer, and death animations.
- Expanded Cursed Forest arena with roughly twice the previous playable diameter.
- Distinct landmarks: Crystal Grove, Ruined Observatory, Moonwell, and the Ancient Rift Gate.
- Camera-relative mobile joystick and keyboard controls.
- Procedural forest arena, stylized mage and enemy models, glowing spell effects, and card-based level-ups.
- Persistent Runegold shop, enemy waves, and a multi-phase boss battle.
- English-only game interface, menus, upgrade cards, notifications, and settings.
- PWA update checks on launch, every 15 minutes, and when the app returns to the foreground.
- Manual update check and reload controls in Settings, accessible from the main menu and pause screen.
- KayKit Adventurers GLBs are downloaded from a pinned CC0 source revision and SHA-verified by scripts/sync-hero-assets.mjs before development and production builds.
- The service worker caches GLB files after they are downloaded, allowing already loaded heroes to be reused offline.
- Production app is published at the project root and mirrored under /dist/ to preserve existing iPhone Home Screen installations.

## Copyright and third-party licenses

Original game code, gameplay logic, interface, and procedural visuals are © 2026 RIFTBOUND. The project includes Babylon.js (Apache License 2.0) and the Google Fonts families DM Sans and Marcellus (SIL Open Font License 1.1). Required notices and license copies are shipped under public/THIRD-PARTY-NOTICES.txt and public/licenses/.

RIFTBOUND is an independent project. It is not affiliated with The Spell Brigade or Spellbreak, and it does not use their original game assets, models, audio, or logos.

## Development

    npm install
    npm run dev
    npm run build
    npm run preview

The playable mage characters use externally authored, CC0-licensed, rigged KayKit GLB assets. The forest, enemy models, spell effects, and other remaining game visuals are still generated procedurally with Babylon.js. Bespoke hero models, enemy animation, audio, and online co-op remain future work.
