# Changelog

## [0.17.1] – 2026-12-26
- Fixed the mobile XP level orb placement: it now sits at the left end of the full-width XP rail, matching the reference layout instead of appearing at the lower-right.
- Changed the level orb text from "LEVEL 1" to the numeric level only so the value fits cleanly inside the circular badge.
- Reworked the mobile AUTO MOVE control from a narrow stacked button into a compact horizontal glass pill above the lower-right combat dock.
- Tuned spacing for short landscape screens as well as portrait phones.
- Preserved the 0.17.0 camera, raised cobblestone paths, horde formations, health/XP logic, saves, Rift waypoint, and all combat behavior.
- Updated runtime, app, package, manifest, and service-worker versions to 0.17.1.

# Changelog

## [0.17.0] – 2026-12-26
- Reframed the game camera into a much steeper top-down/isometric battlefield view, with a wider field of view and larger map coverage.
- Kept the camera azimuth fixed so touch, keyboard, AUTO MOVE, and the Rift waypoint preserve consistent direction.
- Added raised, hand-laid cobblestone paths across the ground-textured forest, connecting the Crystal Grove, Observatory, Moonwell, Rift Gate, and outer landmarks. Reusable mesh instances keep the path detail efficient.
- Rebuilt the in-run HUD around the gameplay reference: hero identity and mission progress at the top, compact time/pause tools, and a centered ability dock at the bottom.
- Moved the health meter to a large orange vitality bar beneath the abilities, with a separate full-width purple XP rail and level orb at the bottom edge.
- Preserved existing DOM hooks for health, XP, level, timer, kills, gold, ability ranks, cooldowns, boss health, and Rift waypoint.
- Added a solo hero identity badge without showing fake teammates; the header leaves room for future co-op party members.
- Added directional horde formations that spawn in visible packs rather than only isolated single enemies.
- Raised the active enemy budget to 44 on mobile and 58 on wider devices; horde size and frequency increase as the expedition advances.
- Reset horde timing for each expedition and retained existing enemy cleanup, XP, Runegold, Rift event, boss, and skill progression.
- Updated runtime, app, package, manifest, and service-worker versions to 0.17.0.

# Changelog

## [0.16.0] – 2026-12-26
- Reworked the gameplay camera from the previous shallow .92-radian orbit angle to a steeper .66-radian top-down perspective inspired by The Spell Brigade.
- Pulled the camera back to 40.5 world units on mobile and 38.5 on wider screens so more enemy formations, terrain, and spell zones remain visible.
- Tuned the mobile and desktop field of view independently while retaining perspective depth.
- Added a smooth 3.2-unit forward look-ahead so the hero sits slightly below screen centre and more of the path ahead stays visible.
- Kept the camera azimuth fixed and inputs disabled, preserving consistent joystick, keyboard, AUTO MOVE, and Rift waypoint directions.
- Reset the camera focus to the new framing at the start of each expedition.
- Updated runtime, app, package, manifest, and service-worker versions to 0.16.0.
- Retained all 0.15.0 world art, lighting, particles, enemy effects, save data, Rift systems, and legacy PWA path.

# Changelog

## [0.15.0] – 2026-12-26
- Expanded the enchanted forest's visual dressing with more varied KayKit tree, bush, grass, and rock instances while preserving all landmark clearings.
- Added subtle wind movement to the outer canopy trees and the instanced forest canopy.
- Added colourful wildflower patches, fallen mossy logs, luminous mooncap mushroom clusters, and floating ambient forest motes.
- Added localized cyan, amber, teal, and violet bounce-light around the Crystal Grove, Observatory, Moonwell, and Stormspire.
- Refined lighting, fog, and glow to create a brighter, more saturated storybook-fantasy presentation while keeping enemy silhouettes readable.
- Added a soft ground shadow beneath the player and every enemy to improve contact and depth.
- Elite and boss rift auras now rotate and pulse, and enemies have a subtle idle lean.
- Rebuilt firebolts with layered halos, hot cores, and trailing embers; projectiles rotate while travelling.
- Reworked lightning into a bright inner bolt, coloured outer arc, and branching fork.
- Frost Nova now erupts with rising faceted ice crystals, and runic shockwaves carry small rotating fragments.
- Spell bursts now rotate and fade, with corrected particle velocity integration so sparks travel smoothly instead of losing velocity exponentially.
- Layered experience shards with a glowing core and halo.
- Preserved existing controls, AUTO MOVE, all skills and evolutions, Rift Convergence, hero GLBs/animations, saved progression, and failed-Rift continuation.
- Aligned runtime, app, package, manifest, and service-worker versions to 0.15.0.

# Changelog

## [0.14.0] – 2026-12-26
- Rebuilt the main menu as a premium fantasy title screen with a crest, stronger RIFTBOUND wordmark, realm summary strip, refined champion selection, and clearer primary/secondary action hierarchy.
- Added a consistent dark-glass, carved-gold panel system across the shop, settings, pause, result, Rift reward, and level-up screens.
- Refined hero cards with stronger class accents, better selected states, improved spacing, and readable labels.
- Reworked shop and permanent-upgrade presentation with clearer hierarchy and premium surfaces.
- Refined the in-game HUD: vitals, timer, pause control, stats, objective, boss health, active Rift panel, auto-move control, joystick, and ability readouts.
- Updated mobile and landscape layouts with safe-area spacing, tighter menu composition, responsive choice cards, and scroll-safe overlays.
- Added subtle status/title motion and hover feedback while respecting prefers-reduced-motion.
- Preserved gameplay mechanics, enemy behaviours, hero models and animations, existing progression, saves, and the 0.13.1 missed-Rift behavior.
- Updated package, visible app, PWA manifest, and service-worker cache to 0.14.0.

# Changelog

## [0.13.1] – 2026-12-26
- Changed failed Rift Convergence handling so missing the optional event never calls the mission-ending flow or resets expedition progress.
- Tagged enemies spawned by the active Rift event and remove only those bonus enemies when that event collapses, preventing its extra wave from snowballing into an unintended run-ending enemy pile-up.
- The player keeps current health, level, kills, Runegold, skills, Rift Blessings, and normal mission timing.
- The Rift HUD closes with a clear "RIFT MISSED · EXPEDITION CONTINUES" message; a later portal can still appear after its normal cooldown.
- Updated package, visible app, PWA manifest, and service-worker cache to 0.13.1.

## [0.13.0] – 2026-12-26
- Added a live directional arrow to the active Rift Convergence HUD.
- The arrow rotates relative to the camera's current heading, so it points toward the active portal even when the player changes direction.
- Added a live distance readout in world units and a proximity highlight once the player enters the stabilization radius.
- The waypoint appears only while a Rift Convergence is active and is hidden when the event ends or the run resets.
- Updated service-worker cache, manifest, app, package, and visible version to 0.13.0.

## [0.12.0] – 2026-12-26
- Stored all 34 verified hero, animation-donor, forest, texture, and CC0 license assets directly under public/ so clean production builds do not depend on third-party download availability; asset-sync scripts still verify every byte against its pinned Git blob hash.
- Reworked hero auras with a brighter ground sigil, animated waist halo, and class-specific orbiting elemental fragments.
- Ignis now radiates ember fragments, Frost orbits glacial shards, and Noctis carries a wider, slower void constellation.
- Added gentle pulsing and individualized orbit speeds while keeping the aura parented to the player rig.
- Kept the larger Cursed Forest, outer biomes, Rift Convergence events, all three Rift Blessings, existing hero GLBs, animations, and progression.
- Updated visible version, package version, manifest, and service-worker cache to 0.12.0.

## [0.11.0] – 2026-12-26
- Expanded the playable Cursed Forest radius from 43 to 58 world units and widened the ground mesh to 164 units.
- Increased outer vegetation, grasses, rocks, and forest instances to fill the new playable areas while preserving landmark clearings.
- Added an outer treeline beyond the playable boundary for a stronger sense of depth.
- Added three fully built outer landmarks: Sunken Causeway, Stormspire, and Ashen Crown.
- Increased the camera's starting distance slightly for a more readable view of the larger battlefield.
- Added the optional Rift Convergence event at rotating outer landmarks, first opening at 00:48 and returning during a run.
- Each convergence opens a 56-second combat challenge: stand within the rune circle to stabilize the portal while enemies spawn from the site and kills within the area accelerate progress.
- Successful stabilization pauses the run and presents three Rift Blessing choices.
- Added Astral Orbit: spectral shards orbit the hero and damage nearby enemies; ranks add shards and damage.
- Added Echo Pulse: periodic radial damage and brief enemy stuns, with stronger effects at higher ranks.
- Added Soul Bloom: kill streaks restore health, with more frequent and stronger healing at higher ranks; the first rank also grants an immediate heal.
- Rift Blessings are run-scoped, stack to three ranks, and reset on a new expedition; persistent Runegold and existing meta saves remain unchanged.
- Event enemies spawn around the active landmark and are capped by the existing enemy population limit.
- Updated event HUD, reward draft, service-worker cache, manifest, app, package, and visible version to 0.11.0.
- Retained legacy /dist/ PWA entry compatibility.

## [0.10.0] – 2026-12-26
- Replaced all three playable hero meshes with the brighter, more expressive KayKit Adventurers 2.0 characters: Knight, Mage, and Hooded Rogue.
- Kept the character identities and gameplay passives, while renaming their role titles to Ember Knight, Frostweaver, and Voidstalker.
- The new models use the skinned 23-joint Rig_Medium skeleton and retain their textured capes, armor, robes, hoods, and helmet.
- Added a shared, hidden animation donor loaded once; its Idle, Running_A, Spellcast_Shoot, Spellcast_Raise, Cheer, and Death_A groups are retargeted to each hero by matching joint names.
- Preserved layered lower-body locomotion and upper-body spellcasting, so the new heroes can keep running while attacking.
- Redesigned the hero selection cards with matching class accents, role labels, and more readable silhouettes.
- Added pinned, SHA-verified Adventurers 2.0 models and CC0 license provenance to the asset sync step.
- Retained the original Adventurers 1.0 Mage GLB only as an animation donor; its visible character mesh is hidden.
- Preserved the expanded Cursed Forest, AUTO MOVE, the skill draft/evolutions, persistent Runegold, and existing save data.
- Aligned app, package, manifest, and service-worker versions to 0.10.0.

## [0.9.0] – 2026-12-26
- Corrected player orientation to glTF's +Z forward axis; the mage now turns to the actual direction of travel instead of facing 180 degrees off.
- Replaced generic level-up upgrades with an elemental skill-build draft: Fire, Storm, Frost, and Arcane utility cards.
- Added skill ranks and build progress tracking for the current run.
- Added four card rarities: Common, Rare, Epic, and Legendary, with distinct visual treatments and spell-family colours.
- Added legendary evolutions: Inferno Crown, Tempest Crown, and Absolute Zero.
- Added elemental synergies: Steam Conflux (Fire + Frost), Voltaic Ember (Fire + Storm), and Frozen Circuit (Storm + Frost).
- Fire evolution adds impact-area explosions; Voltaic Ember chains fire impacts into nearby enemies.
- Storm evolution increases chain jumps; Frozen Circuit applies a temporary chill.
- Frost skills now apply timed slows; Absolute Zero briefly freezes enemies, and Steam Conflux adds a second damaging shockwave.
- Added a run-scoped skill build display to the level-up draft and element rank labels to the in-game ability HUD.
- Added a variable lightning cooldown to support Storm skill progression.
- Added timed enemy slow/freeze state with proper speed restoration instead of permanently stacking slow effects.
- Preserved AUTO MOVE, the expanded forest, hero rigs, existing gold/meta upgrades, and save data.
- Aligned package, visible app, service worker, and PWA manifest version to 0.9.0.

## [0.8.2] – 2026-12-26
- Fixed erratic character turning during automatic attacks by decoupling body facing from enemy target selection.
- The full character now faces only its current movement direction, with smooth yaw interpolation instead of immediate rotation.
- Automatic fire, chain lightning, and frost targeting no longer request a body turn toward enemies; projectiles and effects still target enemies.
- AUTO MOVE now keeps one experience crystal as its destination until that crystal is collected, avoiding frame-by-frame target switching.
- Reduced continuous enemy repulsion to close-range emergency dodging and softened steering changes for a more stable running path.
- Reset the auto-navigation target and heading cleanly at the start of every expedition.
- Preserved animation layers, combat, map, upgrades, progression, existing saves, and both PWA entry paths.
- Aligned app, package, manifest, and service-worker versions to 0.8.2.

## [0.8.1] – 2026-12-26
- Fixed the attack/movement animation conflict with real skeleton-layer masks rather than suppressing spell animations while moving.
- Idle and Running_A clips now animate the lower-body rig only; Spellcast_Shoot and Spellcast_Raise animate the upper-body rig only.
- Both animation layers can play simultaneously, so legs keep running while the mage aims and casts.
- Added blended animation transitions and a slightly faster run-cycle playback for the actual movement speed.
- Kept victory and defeat animations full-body and mutually exclusive with locomotion.
- Added import-time validation that the expected upper- and lower-body animation targets exist in each GLB.
- Preserved AUTO MOVE, combat, map assets, upgrades, progression, existing saves, and both PWA entry paths.
- Aligned app, package, manifest, and service-worker versions to 0.8.1.

## [0.8.0] – 2026-12-26
- Added a persistent AUTO MOVE toggle to the in-game HUD. When enabled, the mage automatically seeks nearby experience crystals, patrols when none are nearby, and steers away from approaching enemies and the arena boundary.
- Manual joystick and keyboard input temporarily override AUTO MOVE without switching the mode off.
- Fixed the movement/casting animation conflict: running can interrupt a cast animation, and automatic attacks no longer freeze the character's locomotion.
- Added a richer forest asset layer using textured KayKit Forest Nature Pack tree, bush, grass, and rock models.
- Added clustered vegetation, more natural rock silhouettes, and additional painted terrain variation and path detail.
- Replaced the bright square stones around the central rune circle with irregular, darker rock forms.
- Pulled the camera closer and increased key and ambient lighting for a more readable mobile play view.
- Added a pinned CC0 asset-sync script with Git blob SHA verification and service-worker caching for glTF, geometry buffers, and textures.
- Aligned package, visible app, service worker, and PWA manifest version to 0.8.0.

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
