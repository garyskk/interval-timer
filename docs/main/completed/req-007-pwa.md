# PWA [DONE]

## Overview
The app is now an installable PWA: standalone display, portrait, maskable + Apple touch icons, and a Workbox service worker that precaches the app shell for offline use.

## Key Deliverables
- `vite-plugin-pwa` in `vite.config.ts` (`registerType: 'autoUpdate'`, `display: 'standalone'`)
- Icons: `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/maskable-icon-512x512.png`, `public/apple-touch-icon.png` — rasterized from the same clock artwork as `favicon.svg` via `@resvg/resvg-js` (`bun run icons`)
- Apple web-app meta tags in `index.html`
- `tests/pwa.test.ts` for icons, apple meta, and VitePWA config

## Implementation Details
- Production build emits `dist/manifest.webmanifest`, `dist/sw.js`, `dist/registerSW.js`, and Workbox runtime; precache includes 16 shell assets
- Service worker is injected at build time (`injectRegister: 'auto'`), so tests do not import `virtual:pwa-register`
- Testing:
  - Automated (`bun run test`): 69 passing
  - Automated: `bun run lint`, `bun run build` succeed (PWA generateSW)

## Status Notes
- Date: 2026-08-26
- Add-to-home-screen on iPhone Safari requires HTTPS (Cloudflare tunnel, req-009). Local `bun run preview` is enough to inspect the manifest and SW on desktop Chrome
