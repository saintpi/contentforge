import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'

import type { AppContext } from './context.js'
import { securityHeaders } from './http.js'

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

/** Resolves a request path inside the static directory, refusing to escape it. */
export function resolveStaticFile(staticDir: string, pathname: string): string | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  if (decoded.includes('\0')) return null

  const target = resolve(staticDir, `.${decoded.startsWith('/') ? decoded : `/${decoded}`}`)
  if (target !== staticDir && !target.startsWith(staticDir + sep)) return null
  return target
}

function sendFile(
  res: ServerResponse,
  file: string,
  pathname: string,
  cookies: string[],
): void {
  const stat = statSync(file)
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'
  const immutable = pathname.startsWith('/assets/') || pathname.startsWith('/media/')
  const headers: Record<string, string | string[]> = {
    'Content-Type': type,
    'Content-Length': String(stat.size),
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...securityHeaders(),
  }
  if (cookies.length) headers['Set-Cookie'] = cookies
  res.writeHead(200, headers)
  createReadStream(file).pipe(res)
}

/**
 * Serves the built SPA: real files win, everything else falls back to
 * index.html so the hash router can take over.
 */
export function handleStatic(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  ctx: AppContext,
): void {
  const method = (req.method ?? 'GET').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', ...securityHeaders() })
    res.end()
    return
  }

  const file = resolveStaticFile(ctx.config.staticDir, url.pathname)
  if (file && existsSync(file) && statSync(file).isFile()) {
    sendFile(res, file, url.pathname, ctx.cookies)
    return
  }

  const index = join(ctx.config.staticDir, 'index.html')
  if (existsSync(index)) {
    sendFile(res, index, '/index.html', ctx.cookies)
    return
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...securityHeaders() })
  res.end('ContentForge: the front-end build is missing. Run `npm run build`.\n')
}
