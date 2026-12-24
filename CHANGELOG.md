# Changelog

## [0.2.2] – 2026-12-25
- Added inline critical styling so the page remains dark and correctly layered if the stylesheet bundle fails.
- Added a visible startup error panel if the Babylon.js app does not initialize.
- Changed PWA navigation requests to network-first with no-store to prevent stale HTML shells.
- Disabled service worker script update caching and trigger update checks when the app returns to the foreground.
- Bumped PWA cache, manifest start URL and visible game version to 0.2.2.

## [0.2.1] – 2026-12-25
- Fixed host-relative asset paths for GitHub Pages and Netlify.
- Added GitHub Pages production deployment after a successful build.
- Made service worker registration and cache scope-aware for subpath hosting.

## [0.2.0] – 2026-12-25
- Added three selectable mages, expanded arena and enemies, elemental attacks, upgrade choices and a boss encounter.
- Added rewards, responsive HUD and pause/result screens.
