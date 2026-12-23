import { createHash, randomBytes } from 'node:crypto'

import type { Database, SessionRecord } from './store.js'

export interface SessionMeta {
  ip: string
  userAgent: string
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url')
}

/** Only the hash of a token is stored, so a leaked database cannot be replayed. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createSession(
  db: Database,
  userId: string,
  meta: SessionMeta,
  ttlMs: number,
): { token: string; record: SessionRecord } {
  const token = randomToken(32)
  const now = new Date()
  const record: SessionRecord = {
    id: hashToken(token),
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
    lastSeenAt: now.toISOString(),
    userAgent: meta.userAgent.slice(0, 200),
    ip: meta.ip,
  }
  db.insertSession(record)
  return { token, record }
}

/** Resolves a raw cookie token to a live session, or null when it is not usable. */
export function readSession(db: Database, token: string | undefined): SessionRecord | null {
  if (!token) return null
  const record = db.findSession(hashToken(token))
  if (!record) return null
  if (record.expiresAt <= new Date().toISOString()) {
    db.deleteSession(record.id)
    return null
  }
  return record
}

export function destroySession(db: Database, token: string | undefined): void {
  if (!token) return
  db.deleteSession(hashToken(token))
}

/**
 * Session fixation guard: a sign-in always hands out a brand new session id
 * and invalidates the one that was presented with the request.
 */
export function rotateSession(
  db: Database,
  previousToken: string | undefined,
  userId: string,
  meta: SessionMeta,
  ttlMs: number,
): { token: string; record: SessionRecord } {
  destroySession(db, previousToken)
  return createSession(db, userId, meta, ttlMs)
}
