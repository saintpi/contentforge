import type { IncomingMessage, ServerResponse } from 'node:http'

import { verifyCsrf } from './csrf.js'
import type { AppContext } from './context.js'
import {
  BodyError,
  clientIp,
  parseCookies,
  readJsonBody,
  requestOrigin,
  sendJson,
  SESSION_COOKIE,
  serializeCookie,
} from './http.js'
import { DUMMY_HASH, hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from './passwords.js'
import { sameSecret } from './secrets.js'
import { createSession, destroySession, hashToken, randomToken, readSession, rotateSession } from './sessions.js'
import type { InviteRecord, ResetRecord, Role, UserRecord } from './store.js'

/** Deliberately vague: the same message for every failed sign-in. */
const GENERIC_SIGNIN_ERROR = 'Invalid email or password'
const GENERIC_INVITE_ERROR = 'This link is invalid or has expired'

export interface PublicUser {
  id: string
  email: string
  name: string
  role: Role
  disabled: boolean
  mustChangePassword: boolean
  createdAt: string
  lastLoginAt: string | null
}

function publicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    disabled: user.disabled,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  }
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  res.writeHead(405, { Allow: allow, 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify({ error: 'method_not_allowed' }))
}

function currentUser(req: IncomingMessage, ctx: AppContext): UserRecord | null {
  const cookies = parseCookies(req.headers.cookie)
  const session = readSession(ctx.db, cookies[SESSION_COOKIE])
  if (!session) return null
  const user = ctx.db.findUserById(session.userId)
  if (!user || user.disabled) return null
  return user
}

function requireCsrf(req: IncomingMessage, res: ServerResponse, ctx: AppContext): boolean {
  const cookies = parseCookies(req.headers.cookie)
  const result = verifyCsrf(req, cookies, ctx.config.publicUrl)
  if (!result.ok) {
    sendJson(res, 403, { error: 'csrf_failed', reason: result.reason }, ctx.cookies)
    return false
  }
  return true
}

function requireAdmin(req: IncomingMessage, res: ServerResponse, ctx: AppContext): UserRecord | null {
  const user = currentUser(req, ctx)
  if (!user) {
    sendJson(res, 401, { error: 'unauthenticated' }, ctx.cookies)
    return null
  }
  if (user.role !== 'admin') {
    sendJson(res, 403, { error: 'forbidden' }, ctx.cookies)
    return null
  }
  return user
}

function sessionCookie(ctx: AppContext, token: string): string {
  return serializeCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: ctx.secure,
    path: '/',
    maxAge: Math.floor(ctx.config.sessionTtlMs / 1000),
  })
}

function userAgent(req: IncomingMessage): string {
  const header = req.headers['user-agent']
  return (Array.isArray(header) ? header[0] : header) ?? 'unknown'
}

async function bodyOf(req: IncomingMessage, res: ServerResponse, ctx: AppContext): Promise<Record<string, unknown> | null> {
  try {
    const body = await readJsonBody(req)
    if (!body || typeof body !== 'object') {
      sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
      return null
    }
    return body as Record<string, unknown>
  } catch (err) {
    if (err instanceof BodyError) {
      sendJson(res, err.status, { error: err.message }, ctx.cookies)
      return null
    }
    sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
    return null
  }
}

function tooManyRequests(res: ServerResponse, ctx: AppContext, retryAfterMs: number): void {
  res.setHeader('Retry-After', String(Math.max(1, Math.ceil(retryAfterMs / 1000))))
  sendJson(
    res,
    429,
    { error: 'too_many_attempts', message: 'Too many attempts. Try again later.' },
    ctx.cookies,
  )
}

/* ------------------------------------------------------------- endpoints */

/**
 * Whether the workspace still has no accounts at all.
 *
 * This is the only public hint about the account state, and it stays true
 * only until the first admin exists. It tells an owner who arrives at a
 * sign-in form they cannot pass, that the workspace needs its first admin.
 */
function setupStatus(res: ServerResponse, ctx: AppContext): void {
  sendJson(res, 200, { needsSetup: ctx.db.listUsers().length === 0 }, ctx.cookies)
}

/**
 * Creates the first admin from the browser.
 *
 * Only possible while the database has no accounts, and only with the
 * SETUP_TOKEN from the environment. The token is compared in constant time.
 * Once an account exists this endpoint does nothing, so the token cannot be
 * reused to add a second admin later.
 */
async function runSetup(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: AppContext,
): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const body = await bodyOf(req, res, ctx)
  if (!body) return

  if (ctx.db.listUsers().length > 0) {
    sendJson(res, 409, { error: 'already_setup' }, ctx.cookies)
    return
  }
  if (!ctx.config.setupToken) {
    sendJson(res, 404, { error: 'not_found' }, ctx.cookies)
    return
  }

  const token = typeof body.token === 'string' ? body.token : ''
  if (!sameSecret(token, ctx.config.setupToken)) {
    ctx.limiters.acceptIp.fail(clientIp(req, ctx.config.trustProxy))
    sendJson(res, 403, { error: 'invalid_setup_token' }, ctx.cookies)
    return
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!isEmail(email) || password.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
    return
  }

  const now = new Date().toISOString()
  const user: UserRecord = {
    id: randomToken(12),
    email,
    name: name || email.split('@')[0],
    role: 'admin',
    passwordHash: await hashPassword(password),
    createdAt: now,
    disabled: false,
    mustChangePassword: false,
    lastLoginAt: now,
  }
  ctx.db.insertUser(user)

  const { token: sessionToken } = createSession(
    ctx.db,
    user.id,
    { ip: clientIp(req, ctx.config.trustProxy), userAgent: userAgent(req) },
    ctx.config.sessionTtlMs,
  )
  ctx.cookies.push(sessionCookie(ctx, sessionToken))
  console.log(`[auth] first admin created through setup (${email})`)
  sendJson(res, 201, { user: publicUser(user) }, ctx.cookies)
}

function health(res: ServerResponse, ctx: AppContext): void {
  sendJson(
    res,
    200,
    { status: 'ok', uptime: Math.round(process.uptime()), time: new Date().toISOString() },
    ctx.cookies,
  )
}

function me(req: IncomingMessage, res: ServerResponse, ctx: AppContext): void {
  const cookies = parseCookies(req.headers.cookie)
  const session = readSession(ctx.db, cookies[SESSION_COOKIE])
  if (!session) {
    sendJson(res, 401, { error: 'unauthenticated' }, ctx.cookies)
    return
  }
  const user = ctx.db.findUserById(session.userId)
  if (!user || user.disabled) {
    destroySession(ctx.db, cookies[SESSION_COOKIE])
    sendJson(res, 401, { error: 'unauthenticated' }, ctx.cookies)
    return
  }

  const now = Date.now()
  if (now - new Date(session.lastSeenAt).getTime() > 60_000) {
    ctx.db.touchSession(session.id, new Date(now).toISOString())
  }
  sendJson(res, 200, { user: publicUser(user) }, ctx.cookies)
}

async function signin(req: IncomingMessage, res: ServerResponse, ctx: AppContext): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const body = await bodyOf(req, res, ctx)
  if (!body) return

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!email || !password) {
    sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
    return
  }

  const ip = clientIp(req, ctx.config.trustProxy)
  const ipStatus = ctx.limiters.signinIp.status(ip)
  const emailStatus = ctx.limiters.signinEmail.status(email)
  if (ipStatus.blocked || emailStatus.blocked) {
    tooManyRequests(res, ctx, Math.max(ipStatus.retryAfterMs, emailStatus.retryAfterMs))
    return
  }

  const user = ctx.db.findUserByEmail(email)
  let valid = false
  if (user) {
    valid = await verifyPassword(password, user.passwordHash)
  } else {
    // Keep the response time of an unknown email close to a wrong password.
    await verifyPassword(password, DUMMY_HASH)
  }

  if (!user || !valid || user.disabled) {
    ctx.limiters.signinIp.fail(ip)
    ctx.limiters.signinEmail.fail(email)
    sendJson(res, 401, { error: 'invalid_credentials', message: GENERIC_SIGNIN_ERROR }, ctx.cookies)
    return
  }

  ctx.limiters.signinEmail.succeed(email)

  const cookies = parseCookies(req.headers.cookie)
  const meta = { ip, userAgent: userAgent(req) }
  const { token } = rotateSession(ctx.db, cookies[SESSION_COOKIE], user.id, meta, ctx.config.sessionTtlMs)
  ctx.db.updateUser(user.id, { lastLoginAt: new Date().toISOString() })
  ctx.cookies.push(sessionCookie(ctx, token))

  sendJson(res, 200, { user: publicUser(user) }, ctx.cookies)
}

async function signout(req: IncomingMessage, res: ServerResponse, ctx: AppContext): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const cookies = parseCookies(req.headers.cookie)
  destroySession(ctx.db, cookies[SESSION_COOKIE])
  ctx.cookies.push(
    serializeCookie(SESSION_COOKIE, '', {
      httpOnly: true,
      secure: ctx.secure,
      path: '/',
      maxAge: 0,
    }),
  )
  sendJson(res, 200, { ok: true }, ctx.cookies)
}

async function createInvite(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: AppContext,
): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const admin = requireAdmin(req, res, ctx)
  if (!admin) return

  const body = await bodyOf(req, res, ctx)
  if (!body) return

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!isEmail(email)) {
    sendJson(res, 400, { error: 'invalid_email' }, ctx.cookies)
    return
  }
  if (ctx.db.findUserByEmail(email)) {
    sendJson(res, 409, { error: 'email_in_use' }, ctx.cookies)
    return
  }

  const token = randomToken(32)
  const now = new Date()
  const invite: InviteRecord = {
    id: randomToken(12),
    tokenHash: hashToken(token),
    email,
    name: name || null,
    createdBy: admin.id,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ctx.config.inviteTtlMs).toISOString(),
    usedAt: null,
  }
  ctx.db.insertInvite(invite)

  const origin = requestOrigin(req, ctx.config.publicUrl)
  sendJson(
    res,
    201,
    {
      invite: {
        email,
        name: invite.name,
        expiresAt: invite.expiresAt,
        token,
        url: `${origin}/#/invite/${token}`,
      },
    },
    ctx.cookies,
  )
}

async function acceptInvite(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: AppContext,
): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const body = await bodyOf(req, res, ctx)
  if (!body) return

  const token = typeof body.token === 'string' ? body.token : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!token || password.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
    return
  }

  const ip = clientIp(req, ctx.config.trustProxy)
  const tokenHash = hashToken(token)
  const ipStatus = ctx.limiters.acceptIp.status(ip)
  const tokenStatus = ctx.limiters.acceptToken.status(tokenHash)
  if (ipStatus.blocked || tokenStatus.blocked) {
    tooManyRequests(res, ctx, Math.max(ipStatus.retryAfterMs, tokenStatus.retryAfterMs))
    return
  }

  const now = new Date()
  const nowIso = now.toISOString()
  const invite = ctx.db.findInviteByTokenHash(tokenHash)
  if (!invite || invite.usedAt || invite.expiresAt <= nowIso) {
    ctx.limiters.acceptIp.fail(ip)
    ctx.limiters.acceptToken.fail(tokenHash)
    sendJson(res, 403, { error: 'invalid_invite', message: GENERIC_INVITE_ERROR }, ctx.cookies)
    return
  }

  if (ctx.db.findUserByEmail(invite.email)) {
    sendJson(res, 403, { error: 'invalid_invite', message: GENERIC_INVITE_ERROR }, ctx.cookies)
    return
  }

  const displayName = name || invite.name || invite.email.split('@')[0]
  const user: UserRecord = {
    id: randomToken(12),
    email: invite.email,
    name: displayName,
    role: 'member',
    passwordHash: await hashPassword(password),
    createdAt: nowIso,
    disabled: false,
    mustChangePassword: false,
    lastLoginAt: null,
  }
  ctx.db.insertUser(user)
  ctx.db.markInviteUsed(invite.id, nowIso)

  const { token: sessionToken } = createSession(
    ctx.db,
    user.id,
    { ip, userAgent: userAgent(req) },
    ctx.config.sessionTtlMs,
  )
  ctx.cookies.push(sessionCookie(ctx, sessionToken))

  sendJson(res, 201, { user: publicUser(user) }, ctx.cookies)
}

async function acceptPasswordReset(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: AppContext,
): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const body = await bodyOf(req, res, ctx)
  if (!body) return

  const token = typeof body.token === 'string' ? body.token : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!token || password.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, { error: 'invalid_request' }, ctx.cookies)
    return
  }

  const nowIso = new Date().toISOString()
  const reset = ctx.db.findResetByTokenHash(hashToken(token))
  if (!reset || reset.usedAt || reset.expiresAt <= nowIso) {
    sendJson(res, 403, { error: 'invalid_reset', message: GENERIC_INVITE_ERROR }, ctx.cookies)
    return
  }

  const user = ctx.db.findUserById(reset.userId)
  if (!user || user.disabled) {
    sendJson(res, 403, { error: 'invalid_reset', message: GENERIC_INVITE_ERROR }, ctx.cookies)
    return
  }

  const updated = ctx.db.updateUser(user.id, {
    passwordHash: await hashPassword(password),
    mustChangePassword: false,
  })
  ctx.db.markResetUsed(reset.id, nowIso)
  ctx.db.deleteSessionsForUser(user.id)

  const { token: sessionToken } = createSession(
    ctx.db,
    user.id,
    { ip: clientIp(req, ctx.config.trustProxy), userAgent: userAgent(req) },
    ctx.config.sessionTtlMs,
  )
  ctx.cookies.push(sessionCookie(ctx, sessionToken))

  sendJson(res, 200, { user: publicUser(updated ?? user) }, ctx.cookies)
}

function listUsers(req: IncomingMessage, res: ServerResponse, ctx: AppContext): void {
  const admin = requireAdmin(req, res, ctx)
  if (!admin) return
  sendJson(res, 200, { users: ctx.db.listUsers().map(publicUser) }, ctx.cookies)
}

async function userAction(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: AppContext,
  userId: string,
  action: string,
): Promise<void> {
  if (!requireCsrf(req, res, ctx)) return
  const admin = requireAdmin(req, res, ctx)
  if (!admin) return

  const target = ctx.db.findUserById(userId)
  if (!target) {
    sendJson(res, 404, { error: 'not_found' }, ctx.cookies)
    return
  }

  if (action === 'disable') {
    if (target.id === admin.id) {
      sendJson(res, 400, { error: 'cannot_disable_self' }, ctx.cookies)
      return
    }
    if (target.role === 'admin' && ctx.db.countEnabledAdmins() <= 1) {
      sendJson(res, 400, { error: 'last_admin' }, ctx.cookies)
      return
    }
    const updated = ctx.db.updateUser(target.id, { disabled: true })
    ctx.db.deleteSessionsForUser(target.id)
    sendJson(res, 200, { user: publicUser(updated ?? target) }, ctx.cookies)
    return
  }

  if (action === 'enable') {
    const updated = ctx.db.updateUser(target.id, { disabled: false })
    sendJson(res, 200, { user: publicUser(updated ?? target) }, ctx.cookies)
    return
  }

  if (action === 'password-reset') {
    const token = randomToken(32)
    const now = new Date()
    const reset: ResetRecord = {
      id: randomToken(12),
      tokenHash: hashToken(token),
      userId: target.id,
      createdBy: admin.id,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + ctx.config.resetTtlMs).toISOString(),
      usedAt: null,
    }
    ctx.db.insertReset(reset)
    const updated = ctx.db.updateUser(target.id, { mustChangePassword: true })
    const origin = requestOrigin(req, ctx.config.publicUrl)
    sendJson(
      res,
      200,
      {
        reset: {
          userId: target.id,
          email: target.email,
          expiresAt: reset.expiresAt,
          token,
          url: `${origin}/#/reset/${token}`,
        },
        user: publicUser(updated ?? target),
      },
      ctx.cookies,
    )
    return
  }

  sendJson(res, 404, { error: 'not_found' }, ctx.cookies)
}

/* ----------------------------------------------------------------- router */

export async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  ctx: AppContext,
): Promise<void> {
  const path = url.pathname.replace(/\/+$/, '') || '/'
  const method = (req.method ?? 'GET').toUpperCase()

  if (path === '/api/health') {
    if (method !== 'GET' && method !== 'HEAD') {
      methodNotAllowed(res, 'GET, HEAD')
      return
    }
    health(res, ctx)
    return
  }

  if (!path.startsWith('/api/auth/')) {
    sendJson(res, 404, { error: 'not_found' }, ctx.cookies)
    return
  }

  switch (`${method} ${path}`) {
    case 'GET /api/auth/setup-status':
      setupStatus(res, ctx)
      return
    case 'POST /api/auth/setup':
      await runSetup(req, res, ctx)
      return
    case 'GET /api/auth/me':
      me(req, res, ctx)
      return
    case 'POST /api/auth/signin':
      await signin(req, res, ctx)
      return
    case 'POST /api/auth/signout':
      await signout(req, res, ctx)
      return
    case 'POST /api/auth/invites':
      await createInvite(req, res, ctx)
      return
    case 'POST /api/auth/invites/accept':
      await acceptInvite(req, res, ctx)
      return
    case 'GET /api/auth/users':
      listUsers(req, res, ctx)
      return
    case 'POST /api/auth/password-reset':
      await acceptPasswordReset(req, res, ctx)
      return
    default:
      break
  }

  const action = /^\/api\/auth\/users\/([^/]+)\/(disable|enable|password-reset)$/.exec(path)
  if (action && method === 'POST') {
    await userAction(req, res, ctx, decodeURIComponent(action[1]), action[2])
    return
  }

  if (path.startsWith('/api/auth/')) {
    sendJson(res, 404, { error: 'not_found' }, ctx.cookies)
    return
  }

  methodNotAllowed(res, 'GET, POST')
}
