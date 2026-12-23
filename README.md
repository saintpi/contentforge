# ContentForge

A local prototype of a faceless YouTube Shorts automation studio, aligned to the Clipsly.org workflow: configure a niche, voice, visual style, caption preset, and publishing schedule; review a daily Short; then approve or schedule it. The product UI and visual system are original.

## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:5178/
npm run build    # typecheck + production bundle into dist/
npm run lint
```

> If npm fails with a cache permission error on `~/.npm/_cacache`, install with
> `npm install --cache /tmp/cf-npm-cache`.

## Deploy on Coolify

This project is prepared for a Dockerfile-based Coolify deployment. Connect a Git repository containing the project, create an Application from that repository, select the root `Dockerfile`, and expose container port `80`. Coolify should provide HTTPS through its proxy. The Docker build compiles the Vite app and serves `dist/` with nginx; hash routes fall back to `index.html`. `.dockerignore` excludes `.env.local` and other environment/credential files from the build context.

The current app is still a local-demo frontend. Deploying it will not enable model generation, ComfyUI rendering, YouTube uploads, or scheduling against real services. Do not add Access credentials as Vite build variables; they would be exposed to browsers. Those integrations need a server-side API layer first.

## Product workflow

- **Today** — inspect the generated Short, script, visual/caption preview, creation pipeline, review actions, upcoming schedule, and recent performance.
- **Review** — edit script and metadata, regenerate a topic, request a revision, approve, or schedule a Short.
- **Queue** — filter and inspect Shorts by status, channel, and date.
- **Channels** — configure per-channel niche, audience, voice, visual style (including gameplay and whiteboard), caption preset, posting time, and timezone. Switch the active channel and set review-first or auto-publish preferences.
- **Settings** — set workspace defaults and inspect local-demo constraints.
- **Clip Empire** — a distinct Pro module preview for podcast/interview clipping and creator outreach.

The workspace stores its local demo state in the browser and can be reset from Settings. No changes post to a real YouTube account.

## Design direction — "Control Room"

A dark, instrument-like operations workspace. A warm paper-toned vertical Short preview is the visual focal point; carbon panels and hairline rules keep the schedule and settings scannable, while signal lime marks ready/selected actions and amber marks review or demo status.

- **Colour** — carbon `#0a0c0b` → panel `#101311`, ink `#eef2ea`, signal lime `#d9f45b`, with amber/mint/ember for status.
- **Type** — Space Grotesk for display and controls, Archivo for body, IBM Plex Mono for time and metrics, Instrument Serif for editorial moments.
- **Motion** — only where it explains workflow state.

## Architecture

```
src/
  lib/        Shorts/channel types, topic catalogue, local generation, formatting,
              persistence, state store and hash router
  components/ app shell, channel switcher, Short preview, status, dialogs and UI primitives
  views/      Today, Short review, queue, channels, settings and Clip Empire
```

No router, icon, or state library — every dependency earns its place.

## Prototype scope

This is a **local UI prototype**, not a production automation service. Topic selection, script/metadata generation, voiceover and visual previews, pipeline progress, schedule and publishing states use local sample/demo behavior. There is no AI provider, real video/audio renderer, YouTube OAuth connection/uploader, background scheduler, or production database. A Short shown as posted or scheduled is demo state only. The interface labels these boundaries; do not treat sample views or connection indicators as real account data.
