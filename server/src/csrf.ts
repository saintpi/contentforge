import { timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'

import { CSRF_COOKIE } from './http.js'

export interface CsrfResult {
  ok: boolean
  reason: 'missing_token' | 'mismatch' | 'origin_mismatch'
}

function headerValue(req: IncomingMessage, name: string): string {
  const raw = req.headers[name]
  if (Array.isArray(raw)) return raw[0] ?? ''
  return raw ?? ''
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.toLowerCase()
  } catch {
    return ''
  }
}

function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  if (left.length === 0 || left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

/**
 * Double-submit token check plus an Origin/Referer sanity check.
 *
 * The browser sends the `cf_csrf` cookie (readable by JS) and the SPA copies
 * it into the `X-CSRF-Token` header. An attacker on another origin can post
 * the cookie but cannot read it, so it cannot produce a matching header.
 */
export function verifyCsrf(
  req: IncomingMessage,
  cookies: Record<string, string>,
  publicUrl: string,
): CsrfResult {
  const cookieToken = cookies[CSRF_COOKIE] ?? ''
  const headerToken = headerValue(req, 'x-csrf-token')
  if (!cookieToken || !headerToken) return { ok: false, reason: 'missing_token' }
  if (!sameToken(cookieToken, headerToken)) return { ok: false, reason: 'mismatch' }

  const origin = headerValue(req, 'origin')
  if (origin) {
    const originHost = hostOf(origin)
    const allowed = new Set<string>()
    const requestHost = headerValue(req, 'host').split(',')[0].trim().toLowerCase()
    const forwardedHost = headerValue(req, 'x-forwarded-host').split(',')[0].trim().toLowerCase()
    if (requestHost) allowed.add(requestHost)
    if (forwardedHost) allowed.add(forwardedHost)
    if (publicUrl) allowed.add(hostOf(publicUrl))
    if (originHost && !allowed.has(originHost)) return { ok: false, reason: 'origin_mismatch' }
  }

  return { ok: true, reason: 'missing_token' }
}
