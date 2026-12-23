import { join, resolve } from 'node:path'

export interface Config {
  port: number
  host: string
  /** Directory that holds the JSON database (mount a volume here in Docker). */
  dataDir: string
  dbFile: string
  /** Directory with the built SPA assets (dist/). */
  staticDir: string
  adminEmail: string
  adminPassword: string
  adminName: string
  /**
   * One-time token that lets the owner create the first admin from the
   * browser when the environment variables were not set. Only usable while
   * the database has no accounts.
   */
  setupToken: string
  sessionTtlMs: number
  inviteTtlMs: number
  resetTtlMs: number
  /** 'auto' sets the Secure cookie flag only for HTTPS requests. */
  secureCookies: 'auto' | 'always' | 'never'
  trustProxy: boolean
  /** Public origin used to build invite links (e.g. https://contentforge.pivllc.us). */
  publicUrl: string
}

function readNumber(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = env[key]
  if (!raw) return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : fallback
}

function readFlag(env: NodeJS.ProcessEnv, key: string, fallback: boolean): boolean {
  const raw = env[key]
  if (raw === undefined || raw.trim() === '') return fallback
  const value = raw.trim().toLowerCase()
  return value === '1' || value === 'true' || value === 'yes' || value === 'on'
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const dataDir = resolve(env.DATA_DIR?.trim() || 'data')
  const secure = (env.SESSION_COOKIE_SECURE ?? 'auto').trim().toLowerCase()

  return {
    port: readNumber(env, 'PORT', 8080),
    host: env.HOST?.trim() || '0.0.0.0',
    dataDir,
    dbFile: join(dataDir, 'contentforge.json'),
    staticDir: resolve(env.STATIC_DIR?.trim() || 'dist'),
    adminEmail: (env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
    adminPassword: env.ADMIN_PASSWORD ?? '',
    adminName: (env.ADMIN_NAME ?? '').trim() || 'Administrator',
    setupToken: (env.SETUP_TOKEN ?? '').trim(),
    sessionTtlMs: readNumber(env, 'SESSION_TTL_HOURS', 168) * 3_600_000,
    inviteTtlMs: readNumber(env, 'INVITE_TTL_HOURS', 168) * 3_600_000,
    resetTtlMs: readNumber(env, 'RESET_TTL_HOURS', 24) * 3_600_000,
    secureCookies:
      secure === 'always' || secure === 'true'
        ? 'always'
        : secure === 'never' || secure === 'false'
          ? 'never'
          : 'auto',
    trustProxy: readFlag(env, 'TRUST_PROXY', true),
    publicUrl: (env.PUBLIC_URL ?? '').trim().replace(/\/+$/, ''),
  }
}
