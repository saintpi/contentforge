import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'

import { handleApi } from './api.js'
import { loadConfig } from './config.js'
import type { AppContext, Limiters } from './context.js'
import {
  CSRF_COOKIE,
  isHttps,
  parseCookies,
  sendJson,
  serializeCookie,
} from './http.js'
import { hashPassword, MIN_PASSWORD_LENGTH } from './passwords.js'
import { RateLimiter } from './rateLimit.js'
import { randomToken } from './sessions.js'
import { handleStatic } from './static.js'
import { Database } from './store.js'
import type { UserRecord } from './store.js'

const config = loadConfig()

const db = new Database(config.dbFile)
db.load()

const limiters: Limiters = {
  // 20 failures per IP, 5 per email address, exponential backoff up to 15 min.
  signinIp: new RateLimiter(20, 5_000, 900_000),
  signinEmail: new RateLimiter(5, 5_000, 900_000),
  acceptIp: new RateLimiter(20, 5_000, 900_000),
  acceptToken: new RateLimiter(5, 5_000, 900_000),
}

/**
 * Invite-only access: the very first account is created from the environment.
 * After that, only an admin can hand out invite links.
 */
async function bootstrapAdmin(): Promise<void> {
  if (db.listUsers().length > 0) return

  if (!config.adminEmail || !config.adminPassword) {
    console.warn(
      '[auth] no accounts exist and ADMIN_EMAIL/ADMIN_PASSWORD are not set — nobody can sign in until they are.',
    )
    return
  }
  if (config.adminPassword.length < MIN_PASSWORD_LENGTH) {
    console.error(
      `[auth] ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters — no account was created.`,
    )
    return
  }

  const now = new Date().toISOString()
  const user: UserRecord = {
    id: randomToken(12),
    email: config.adminEmail,
    name: config.adminName,
    role: 'admin',
    passwordHash: await hashPassword(config.adminPassword),
    createdAt: now,
    disabled: false,
    mustChangePassword: false,
    lastLoginAt: null,
  }
  db.insertUser(user)
  console.log(`[auth] bootstrapped the first admin account (${config.adminEmail})`)
}

function prune(): void {
  const now = new Date().toISOString()
  db.pruneSessions(now)
  db.pruneInvites(now)
  db.pruneResets(now)
  limiters.signinIp.sweep()
  limiters.signinEmail.sweep()
  limiters.acceptIp.sweep()
  limiters.acceptToken.sweep()
}

const server = createServer((req, res) => {
  void handle(req, res)
})

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const started = Date.now()
  const cookies = parseCookies(req.headers.cookie)
  const secure =
    config.secureCookies === 'always' ||
    (config.secureCookies === 'auto' && isHttps(req))

  const ctx: AppContext = { config, db, limiters, cookies: [], secure }

  // Every visitor gets a double-submit CSRF token; the SPA copies it into
  // the X-CSRF-Token header on state-changing requests.
  if (!cookies[CSRF_COOKIE]) {
    ctx.cookies.push(
      serializeCookie(CSRF_COOKIE, randomToken(24), {
        secure,
        path: '/',
        maxAge: 60 * 60 * 12,
      }),
    )
  }

  let pathname = '/'
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
    pathname = url.pathname
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url, ctx)
    } else {
      handleStatic(req, res, url, ctx)
    }
  } catch (err) {
    console.error('[server] request failed', err instanceof Error ? err.message : err)
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'server_error' }, ctx.cookies)
    } else {
      res.end()
    }
  }

  if (pathname.startsWith('/api/')) {
    console.log(`${req.method ?? 'GET'} ${pathname} ${res.statusCode} ${Date.now() - started}ms`)
  }
}

await bootstrapAdmin()
prune()

const pruneTimer = setInterval(prune, 15 * 60 * 1000)
pruneTimer.unref()

server.listen(config.port, config.host, () => {
  console.log(`ContentForge listening on http://${config.host}:${config.port}`)
  console.log(`  static assets : ${config.staticDir}`)
  console.log(`  database      : ${config.dbFile}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log(`\n[server] ${signal} received, shutting down`)
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 5_000).unref()
  })
}
