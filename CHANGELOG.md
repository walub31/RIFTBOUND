# Changelog

## [0.4.3] – 2026-12-26
- Published the full production app at the project root and mirrored all bundles, manifest, service worker and legal notices under `/dist/` to preserve already-installed iPhone Home Screen links.
- Namespaced service-worker caches by app scope so root and legacy `/dist/` installations do not delete each other's offline shell.


## [0.4.3] – 2026-12-26
- Added automatic PWA update checks on app launch, when returning to the foreground, on focus and every 15 minutes.
- Added a Settings screen reachable from the main menu and pause menu.
- Added visible update status, manual update check and manual app reload controls.
- Defers automatic reload while a run is active so updates do not silently interrupt gameplay.
- Added centered copyright and version footer to the main menu, pause screen and Settings.
- Added third-party notices and license texts for Babylon.js, DM Sans, Marcellus and meshoptimizer.
- Added an independent-project/non-affiliation notice for The Spell Brigade and Spellbreak.
- Updated PWA cache and manifest version to 0.4.3.

## [0.4.1] – 2026-12-26
- Corrected player and enemy facing direction.
- Reduced foliage density and active enemy cap for mobile performance.
- Added mobile render scaling.

## [0.4.0] – 2026-12-26
- Focused the project on one playable map: Verfluchter Wald.
- Rebuilt the map, mage silhouettes and enemy models.
- Improved touch joystick centering and camera-relative movement.
- Redesigned level-up choices as rarity-styled upgrade cards.
