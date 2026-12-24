# The Monotheist Library

The Monotheist Library is an ad-free, Unicode-first scholarly reader for Arabic, Urdu and English texts. It provides multilingual catalogue browsing, Arabic/Urdu-aware search, reader preferences, bookmarks, highlights, study notes and local offline reading support.

## Requirements

- Bun (recommended; the lockfile is `bun.lock`)
- A modern browser with JavaScript, IndexedDB and service-worker support for the full offline experience

## Local development

```sh
bun install --frozen-lockfile
bun run dev
```

The Express development server starts Vite in middleware mode. Open the local address printed in the terminal.

## Quality checks

```sh
bun run lint
bun run test
bun run build
```

GitHub Actions runs these checks for pushes to `main` and `codex/**`, and for pull requests targeting `main`.

## Production

Build and run the Express server:

```sh
bun install --frozen-lockfile
bun run build
NODE_ENV=production PORT=3000 bun run start
```

The server serves the Vite production bundle from `dist/` and exposes `GET /api/health`. Deploy to a Node.js/Bun-capable application host or use the included Dockerfile. This is not a static-only GitHub Pages application: the production entry point is Express.

### Docker

```sh
docker build -t the-monotheist-library .
docker run --rm -p 3000:3000 -e NODE_ENV=production the-monotheist-library
```

Check health at `/api/health`.

## Local data and privacy

Bookmarks, highlights, notes, reading progress, preferences and downloaded-volume records are stored locally in the browser using IndexedDB with graceful in-memory fallback when browser storage is unavailable. Clearing browser/site data can remove this information. There is currently no cross-device account sync or server-side backup; users should not assume that local annotations are backed up.

## Offline behaviour and typography

The production service worker precaches the application shell, uses network-first navigation with a cached shell fallback, and caches same-origin production assets with a bounded runtime cache. API and cross-origin requests are deliberately excluded. The service worker cannot make a first visit available offline; the app must first be loaded online.

The HTML currently loads the Noto Nastaliq Urdu, Noto Naskh Arabic, Amiri, Inter and Newsreader font families from Google Fonts. Those font files are third-party resources and are not guaranteed to be available offline. When unavailable, the reader falls back to installed system fonts. For fully consistent offline typography, bundle licensed font files locally in a later asset-focused change and verify the font licences/attributions.

The service worker cache is an application-shell convenience, not a backup of user data. Browser storage quotas and eviction policies remain controlled by the browser and operating system.

## Deployment configuration

Set `NODE_ENV=production` and provide the platform's `PORT`. Use HTTPS in production so service workers and browser storage APIs are available. Do not configure a static-site deployment that bypasses `server.ts`.

## Project boundaries

This repository represents **The Monotheist Library**. It is separate from The Monotheist Studio and The Monotheist main website.
