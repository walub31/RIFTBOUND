# RIFTBOUND — Spell Survivors

**Version: 0.3.1**

A stylized 3D survivors-like browser game built with Babylon.js, TypeScript and Vite. PWA-ready, mobile-first, single-player prototype with a future co-op direction.

## Gameplay in 0.3.1
- Three playable mages: Ignis, Frost and Noctis, with distinct passives.
- 3D forest arena, animated procedural mage, enemies, crystals and spell effects.
- Touch joystick and keyboard movement (WASD / arrows); automatic firebolts, chain lightning and frost nova.
- Five enemy types, elite variants and a Riss-Titan boss with telegraphed attacks, two enrage phases and summoned minions.
- XP, a 12-choice level-up pool, critical hits and damage mitigation.
- Persistent Runen-Gold shop: permanent spell power, vitality and cooldown upgrades.
- Local best records, pause/resume, run rewards and PWA cache updates.

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

The Vite entry template is `app.html`. The build script prepares `dist/index.html` for static hosting. GitHub Pages branch publishing is supported by a root redirect to the committed `dist/` build; the workflow also uploads the same `dist/` artifact for Actions-based Pages deployments.

Models are procedural Babylon.js meshes; authored models, sound and online co-op are not implemented yet. Real iPhone/Android gameplay QA remains necessary.
