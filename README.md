# RIFTBOUND — Spell Survivors

**Version: 0.4.4**

A single-map 3D survivors game for browser and PWA. Current focus: the Cursed Forest.

## Current features
- Three playable mages: Ignis, Frost, and Noctis.
- Camera-relative mobile joystick and keyboard controls.
- Procedural forest arena, 3D mage and enemy models, spell effects, and card-based level-ups.
- Persistent Runegold shop, enemy waves, and a multi-phase boss battle.
- English-only game interface, menus, upgrade cards, notifications, and settings.
- PWA update checks on launch, every 15 minutes, and when the app returns to the foreground.
- Manual update check and reload controls in Settings, accessible from the main menu and pause screen.
- Production app is published at the project root and mirrored under /dist/ to preserve existing iPhone Home Screen installations.

## Copyright and third-party licenses
Original game code, gameplay logic, interface, and procedural visuals are © 2026 RIFTBOUND. The project includes Babylon.js (Apache License 2.0) and the Google Fonts families DM Sans and Marcellus (SIL Open Font License 1.1). Required notices and license copies are shipped under public/THIRD-PARTY-NOTICES.txt and public/licenses/.

RIFTBOUND is an independent project. It is not affiliated with The Spell Brigade or Spellbreak, and it does not use their original game assets, models, audio, or logos.

## Development
    npm install
    npm run dev
    npm run build
    npm run preview

All game visuals are generated procedurally with Babylon.js in this release. Authored external models, audio, and online co-op remain future work.
