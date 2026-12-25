# Changelog

## [0.3.1] – 2026-12-25
- Added a dedicated Vite app entry template so the repository root can safely redirect to the production game.
- Added a post-build preparation script that creates dist/index.html and a .nojekyll marker.
- Disabled production source maps to reduce the published PWA package size.
- Added a branch-publishing fallback by committing the production dist/ output from GitHub Actions.
- Versioned the service-worker script URL, manifest launch URL and cache to 0.3.1.

## [0.3.0] – 2026-12-25
- Added persistent Runen-Gold meta shop with power, vitality and cooldown upgrades (up to 10 levels).
- Added boss telegraph area attacks, two enrage phases and summoned minions.
- Added wave announcements and revised survival objective.
- Added critical magic hits, damage-reduction upgrades and a larger level-up pool.
- Fixed XP overflow so every level gained is presented in sequence.
- Added mage details and subtle idle animation for player and enemies.
- Added auto-pause on tab/app background and a versioned service-worker script URL.

## [0.2.2] – 2026-12-25
- Added inline startup styling, visible initialization errors and network-first navigation caching.

## [0.2.1] – 2026-12-25
- Fixed deployment-relative paths and automated GitHub Pages deployment.

## [0.2.0] – 2026-12-25
- Added three mages, elemental combat, enemy variants, upgrades and the first boss.
