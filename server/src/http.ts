import type { IncomingMessage, ServerResponse } from 'node:http'

export const SESSION_COOKIE = 'cf_session'
export const CSRF_COOKIE = 'cf_csrf'

export interface CookieOptions {
  maxAge?: number
  httpOnly?: boolean
  secure?: boolean
  path?: string
  sameSite?: 'Lax' | 'Strict'
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const name = part.slice(0, index).trim()
    if (!name) continue
    const raw = part.slice(index + 1).trim()
    try {
      out[name] = decodeURIComponent(raw)
    } catch {
      out[name] = raw
    }
  }
  return out
}

/** Host-only cookie: no Domain attribute, Path=/, HttpOnly where required. */
export function serializeCookie(name: string, value: string, opts: CookieOptions = {}): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${opts.path ?? '/'}`]
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${Math.floor(opts.maxAge)}`)
  if (opts.httpOnly) parts.push('HttpOnly')
  if (opts.secure) parts.push('Secure')
  parts.push(`SameSite=${opts.sameSite ?? 'Lax'}`)
  return parts.join('; ')
}

export function securityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
}

export function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  cookies: string[] = [],
): void {
  const payload = JSON.stringify(body)
  const headers: Record<string, string | string[]> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload)),
    'Cache-Control': 'no-store',
    ...securityHeaders(),
  }
  if (cookies.length) headers['Set-Cookie'] = cookies
  res.writeHead(status, headers)
  res.end(payload)
}

export function sendNoContent(res: ServerResponse, cookies: string[] = []): void {
  const headers: Record<string, string | string[]> = {
    'Cache-Control': 'no-store',
    ...securityHeaders(),
  }
  if (cookies.length) headers['Set-Cookie'] = cookies
  res.writeHead(204, headers)
  res.end()
}

export class BodyError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'BodyError'
    this.status = status
  }
}

export async function readJsonBody(req: IncomingMessage, limit = 64 * 1024): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = chunk as Buffer
    size += buffer.length
    if (size > limit) throw new BodyError('payload_too_large', 413)
    chunks.push(buffer)
  }
  if (!chunks.length) return {}
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    return JSON.parse(text)
  } catch {
    throw new BodyError('invalid_json', 400)
  }
}

export function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const header = req.headers['x-forwarded-for']
    const first = Array.isArray(header) ? header[0] : header?.split(',')[0]
    if (first && first.trim()) return first.trim()
  }
  return req.socket.remoteAddress ?? 'unknown'
}

export function requestOrigin(req: IncomingMessage, publicUrl: string): string {
  if (publicUrl) return publicUrl
  const protoHeader = req.headers['x-forwarded-proto']
  const protoRaw = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader
  const proto = (protoRaw?.split(',')[0] ?? '').trim() || 'http'
  const hostHeader = req.headers['x-forwarded-host'] ?? req.headers.host ?? 'localhost'
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader).split(',')[0].trim()
  return `${proto}://${host}`
}

export function isHttps(req: IncomingMessage): boolean {
  const protoHeader = req.headers['x-forwarded-proto']
  const protoRaw = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader
  const proto = (protoRaw?.split(',')[0] ?? '').trim().toLowerCase()
  if (proto) return proto === 'https'
  return Boolean((req.socket as { encrypted?: boolean }).encrypted)
}
