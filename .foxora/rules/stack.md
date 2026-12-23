# Stack (chosen by owner)

- Frontend: Vite 8 + React 19 + TypeScript 7 + Tailwind CSS 4 (`@tailwindcss/vite`), dev server `http://127.0.0.1:5178/`
- Routing: hand-rolled hash router (`src/lib/router.ts`) — no router dependency
- State: React context + `useReducer` (`src/lib/store.tsx`, `src/lib/storeContext.ts`, `src/lib/useStore.ts`)
- Icons: inline SVG set (`src/components/Icon.tsx`) — no icon dependency
- Fonts (self-hosted, no runtime CDN): Space Grotesk Variable (display), Archivo Variable (body), IBM Plex Mono (timecode/data), Instrument Serif (editorial headline)
- Media: generated stills + one looping mp4 in `public/media/`
- Lint: oxlint

## Run commands

- Install: `npm install`
- Dev: `npm run dev`
- Build: `npm run build`
- Preview: `npm run preview`
- Lint: `npm run lint`

## Notes

- The machine's global npm cache (`~/.npm/_cacache`) is not writable; install with
  `npm install --cache /tmp/cf-npm-cache` if a cache permission error appears.
- `src/lib/storeContext.ts` holds the React context object on its own so hot-reloading
  the provider never swaps the context identity out from under its consumers.
