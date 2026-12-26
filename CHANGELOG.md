# Changelog

## [0.7.0] – 2026-12-26
- Replaced the three procedural player figures with three authored, skinned GLB characters: Knight (Ignis), Mage (Frost), and Hooded Rogue (Noctis).
- Confirmed each imported model contains a 41-joint humanoid rig and animation clips including Idle, Running_A, Spellcast_Raise, Spellcast_Shoot, Hit_A, Cheer, and Death_A.
- Added character-specific equipment visibility so the three mages have distinct silhouettes and props.
- Added runtime animation switching for idle, movement, spellcasting, victory, and defeat.
- Added elemental floating-rune and ground-sigil effects around the active character.
- Added pinned KayKit CC0 asset download and SHA-1 Git-blob verification before development and production builds.
- Added model caching to the service worker and provenance/license notices for the imported character pack.
- Preserved the existing arena, combat, upgrades, controls, shop, save data, and legacy /dist/ PWA route.
- Aligned package, visible app, update cache, and manifest start URL to 0.7.0.

## [0.6.1] – 2026-12-26
- Corrected the PWA manifest start URL to 0.6.1 so newly installed and updated Home Screen apps open with the current release.
- Aligned the package, visible game, app entry, and service-worker versions to 0.6.1.

## [0.6.0] – 2026-12-26
- Expanded the playable Cursed Forest radius from 22 to 43 units and enlarged the ground plane and boundary.
- Pulled the camera back to reveal more of the environment while keeping the mage readable.
- Added a denser outer treeline and additional mid-distance trees, rounded layered canopies, ground foliage, mossy boulders, and glowing mushrooms.
- Added four large landmarks: Crystal Grove, Ruined Observatory, Moonwell, and an expanded Ancient Rift Gate.
- Increased terrain texture detail, softened distant fog, and strengthened environmental glow and lighting.
- Updated the main-menu description, map label, joystick label, PWA cache, package version, and visible game version to 0.6.0.
- Preserved the root and legacy /dist/ PWA entry points.

## [0.5.0] – 2026-12-26
- Added a colorful storybook-fantasy visual pass inspired by broad genre references, not by copied game assets.
- Rebuilt Ignis, Frost, and Noctis with larger heads, expressive faces, broad-brimmed spell hats, chunky sleeves, bright capes, oversized staffs, and unique elemental silhouettes.
- Added more saturated monster materials, stronger focal features, and stylized mesh outlines on key silhouettes.
- Brightened the forest lighting and ground palette while preserving lower-contrast scenery behind the heroes.
- Improved spell readability with faceted spark particles, dual-ring shockwaves, glowing firebolts, and more visible elemental colors.
- Added subtle idle/run animation to the player model.
- Fixed remaining German UI labels and update confirmation copy.
- Updated release version and PWA service-worker cache to 0.5.0.

## [0.4.4] – 2026-12-26
- Translated the complete game experience into English, including mage descriptions, passives, HUD, objectives, boss phases, rewards, upgrade cards, rarity labels, permanent upgrades, notifications, settings, and error messages.
- Updated the HTML language metadata and PWA manifest language to English.
