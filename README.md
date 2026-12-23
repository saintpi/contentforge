# ContentForge

A faceless YouTube Shorts automation studio, aligned to the Clipsly.org workflow: configure a niche, voice, visual style, caption preset, and publishing schedule; review a daily Short; then approve or schedule it. The product UI and visual system are original.

Access is **invite-only**: a Node auth server guards the SPA, admins manage accounts, and every account gets its own isolated workspace.

## Run it

```bash
npm install
npm run build         # typecheck + SPA bundle into dist/ + server build into server/dist/
npm run lint
npm run serve         # http://127.0.0.1:8080/ — API + SPA on one port
npm run test:auth     # 59 end-to-end checks against a throwaway server and database
npm run check:context # fails when .dockerignore hides a file the image build needs
npm run check:build   # reproduces the container build locally with the real Docker context
```



The server bootstraps the first admin from the environment and then only lets admins hand out invite links:

```bash
DATA_DIR=./data ADMIN_EMAIL=you@studio.com ADMIN_PASSWORD='choose-a-strong-one' npm run serve
```

`npm run dev` (Vite on `http://127.0.0.1:5178/`) still serves the SPA, but it has no API to talk to — the auth gate only works against the built app on port `8080`. To use the dev server with the API, add a proxy to `vite.config.ts`:

```ts
server: { host: '127.0.0.1', port: 5178, proxy: { '/api': 'http://127.0.0.1:8080' } },
```

> If npm fails with a cache permission error on `~/.npm/_cacache`, install with
> `npm install --cache /tmp/cf-npm-cache`.

## Access control

- **No public signup.** The first admin comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and is only created when the database has no users. After that, admins create invite links.
- **First-run setup.** If the database is empty and no `ADMIN_EMAIL` was configured, the sign-in screen switches to a "Create the first admin" form. It needs `SETUP_TOKEN` from the deployment environment; the token is compared in constant time and stops working the moment the first account exists. Set `SETUP_TOKEN` to any long random string.
- **Invite links** are single-use, expire after 7 days (`INVITE_TTL_HOURS`) and are shown once — the server only stores a hash of the token, so the link cannot be recovered later.
- **Sessions** live server-side. The cookie is `httpOnly`, `SameSite=Lax`, `Path=/`, host-only (no `Domain`) and `Secure` whenever the request is HTTPS (`SESSION_COOKIE_SECURE=always|never|auto`). A sign-in rotates the session id; sign-out destroys the session.
- **CSRF**: every state-changing endpoint needs the double-submit token (`cf_csrf` cookie copied into the `X-CSRF-Token` header) plus a matching `Origin`/`Host`.
- **Rate limiting** with exponential backoff: 5 failures per email and 20 per IP for sign-in, 5 per token and 20 per IP for invite links. Failures answer with one generic message (`Invalid email or password`) so accounts cannot be enumerated.
- **Passwords** are hashed with `scrypt` (Node's `node:crypto`), a random 16-byte salt per user, stored as `scrypt$1$N$r$p$salt$hash` and compared with `timingSafeEqual`.
- **Per-account workspaces**: the browser stores the workspace under `contentforge.workspace.v2.<userId>`, so two accounts on one machine never share channels or Shorts. The old shared key is handed to the first account that signs in and then removed.

### API

| Method | Path | Who |
| --- | --- | --- |
| `GET` | `/api/health` | anyone |
| `GET` | `/api/auth/setup-status` | anyone — `{ needsSetup }` while the workspace has no accounts |
| `POST` | `/api/auth/setup` | anyone — `{ token, email, name, password }`, only while no accounts exist |
| `GET` | `/api/auth/me` | anyone (401 when signed out) |
| `POST` | `/api/auth/signin` | anyone |
| `POST` | `/api/auth/signout` | anyone |
| `POST` | `/api/auth/invites` | admin — returns the one-time invite link |
| `POST` | `/api/auth/invites/accept` | anyone — `{ token, name, password }` |
| `GET` | `/api/auth/users` | admin |
| `POST` | `/api/auth/users/:id/disable` | admin |
| `POST` | `/api/auth/users/:id/enable` | admin |
| `POST` | `/api/auth/users/:id/password-reset` | admin — returns a one-time reset link |
| `POST` | `/api/auth/password-reset` | anyone — `{ token, password }` |

### Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8080` | Port the Node server listens on |
| `HOST` | `0.0.0.0` | Bind address |
| `DATA_DIR` | `./data` | Directory holding `contentforge.json` |
| `STATIC_DIR` | `./dist` | Directory with the built SPA |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | — | First admin, created only when no users exist |
| `SETUP_TOKEN` | — | One-time token that lets the owner create the first admin from the sign-in screen |
| `SESSION_TTL_HOURS` | `168` | Session lifetime |
| `INVITE_TTL_HOURS` | `168` | Invite link lifetime |
| `RESET_TTL_HOURS` | `24` | Password reset link lifetime |
| `SESSION_COOKIE_SECURE` | `auto` | `auto` sets `Secure` only for HTTPS requests |
| `TRUST_PROXY` | `true` | Read the client IP from `X-Forwarded-For` |
| `PUBLIC_URL` | request origin | Origin used to build invite links, e.g. `https://contentforge.pivllc.us` |

## Deploy on Coolify

The image is a single Node process: it serves `/api/*` **and** the built SPA on container port `8080`, so Coolify needs one port and no extra service.

1. Connect the repository, create an **Application**, pick the root `Dockerfile`.
2. Container port: `8080`. Coolify's proxy provides HTTPS.
3. Environment: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 8 characters), `PUBLIC_URL=https://contentforge.pivllc.us`, `NODE_ENV=production`.
   - **Mount a persistent volume at `/data`** — that is where `contentforge.json` lives. Without it, every redeploy wipes the accounts and the first admin has to be created again.
4. The first start creates the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. If the volume already has users, those variables are ignored on purpose — use the admin screen to add people.
5. **If the environment variables are missing or were added after the first deploy**, set `SETUP_TOKEN` to a long random string, redeploy, and the sign-in screen will offer "Create the first admin". The token only works until the first account exists, so it is safe to leave in place afterwards.

The Dockerfile builds the SPA and the server in one stage and copies both into a `node:22-alpine` runtime that runs as the unprivileged `node` user, with a `HEALTHCHECK` against `/api/health`. `.dockerignore` keeps `.env*` files, the local database and build output out of the build context. `nginx.conf` is kept as an optional reverse-proxy config for setups that still want nginx in front — the image itself no longer contains nginx.

**Check the container build before deploying.** A broad ignore rule once removed `server/src/secrets.ts` from the build context, and the image only failed on the deployment server. `npm run check:context` fails when an ignore rule hides a file the build needs, `npm run check:build` reproduces the container build locally with the real Docker context, and the Dockerfile runs `check:context` itself, so the image build stops before the server does.

## Product workflow

- **Today** — inspect the generated Short, script, visual/caption preview, creation pipeline, review actions, upcoming schedule, and recent performance.
- **Review** — edit script and metadata, regenerate a topic, request a revision, approve, or schedule a Short.
- **Queue** — filter and inspect Shorts by status, channel, and date.
- **Channels** — configure per-channel niche, audience, voice, visual style (including gameplay and whiteboard), caption preset, posting time, and timezone. Switch the active channel and set review-first or auto-publish preferences.
- **Settings** — set workspace defaults and inspect local-demo constraints.
- **Team** — admin-only: list accounts, create invite links, disable or enable members, and trigger a password reset.
- **Clip Empire** — a distinct Pro module preview for podcast/interview clipping and creator outreach.

The workspace stores its local demo state in the browser, per account, and can be reset from Settings. No changes post to a real YouTube account.

## Design direction — "Control Room"

A dark, instrument-like operations workspace. A warm paper-toned vertical Short preview is the visual focal point; carbon panels and hairline rules keep the schedule and settings scannable, while signal lime marks ready/selected actions and amber marks review or demo status. The light theme mirrors the same tokens, so every screen — sign-in and team management included — reads the same in both modes.

- **Colour** — carbon `#0a0c0b` → panel `#101311`, ink `#eef2ea`, signal lime `#d9f45b`, with amber/mint/ember for status.
- **Type** — Space Grotesk for display and controls, Archivo for body, IBM Plex Mono for time and metrics, Instrument Serif for editorial moments.
- **Motion** — only where it explains workflow state.

## Architecture

```
src/
  lib/        Shorts/channel types, topic catalogue, local generation, formatting,
              persistence (per account), state store, hash router, auth client/context
  components/ app shell, channel switcher, Short preview, status, dialogs and UI primitives
  views/      Today, Short review, queue, channels, settings, Clip Empire, sign-in, team
server/src/   Node http server: scrypt passwords, JSON store, sessions, CSRF,
              rate limiting, static SPA serving
```

No router, icon, or state library — every dependency earns its place. The server adds no runtime dependency either: it uses `node:http`, `node:crypto` and `node:fs` only.

**Storage**: a single JSON document (`$DATA_DIR/contentforge.json`) written atomically (temp file + rename). `node:sqlite` is still flagged behind `--experimental-sqlite` on Node 22, which would tie the runtime image to a specific Node minor; the dataset is small and the server is a single process, so the JSON document is the simpler and more portable choice.

## Prototype scope

This is a **local UI prototype**, not a production automation service. Topic selection, script/metadata generation, voiceover and visual previews, pipeline progress, schedule and publishing states use local sample/demo behavior. There is no AI provider, real video/audio renderer, YouTube OAuth connection/uploader, background scheduler, or production database. A Short shown as posted or scheduled is demo state only. The interface labels these boundaries; do not treat sample views or connection indicators as real account data.

The access control around it is real: accounts, sessions, invites and per-account workspaces are enforced by the server.
