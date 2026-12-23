import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export type Role = 'admin' | 'member'

export interface UserRecord {
  id: string
  email: string
  name: string
  role: Role
  passwordHash: string
  createdAt: string
  disabled: boolean
  mustChangePassword: boolean
  lastLoginAt: string | null
}

export interface SessionRecord {
  /** sha256 hex of the session token — the raw token only lives in the cookie. */
  id: string
  userId: string
  createdAt: string
  expiresAt: string
  lastSeenAt: string
  userAgent: string
  ip: string
}

export interface InviteRecord {
  id: string
  tokenHash: string
  email: string
  name: string | null
  createdBy: string
  createdAt: string
  expiresAt: string
  usedAt: string | null
}

export interface ResetRecord {
  id: string
  tokenHash: string
  userId: string
  createdBy: string
  createdAt: string
  expiresAt: string
  usedAt: string | null
}

interface DatabaseShape {
  version: number
  users: UserRecord[]
  sessions: SessionRecord[]
  invites: InviteRecord[]
  resets: ResetRecord[]
}

const DB_VERSION = 1

function emptyDatabase(): DatabaseShape {
  return { version: DB_VERSION, users: [], sessions: [], invites: [], resets: [] }
}

/**
 * Persistence is a single JSON document on disk (`$DATA_DIR/contentforge.json`).
 *
 * Why a file instead of node:sqlite: node:sqlite is still flagged behind
 * `--experimental-sqlite` on Node 22, which would make the runtime image
 * depend on a specific Node minor. The dataset here is small (one workspace,
 * a handful of accounts), the server is a single process, and every write is
 * atomic (temp file + rename), so a JSON document is the simpler and more
 * portable choice.
 */
export class Database {
  private data: DatabaseShape = emptyDatabase()
  private readonly file: string

  constructor(file: string) {
    this.file = file
  }

  load(): void {
    const dir = dirname(this.file)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true, mode: 0o700 })

    if (!existsSync(this.file)) {
      this.data = emptyDatabase()
      this.save()
      return
    }

    try {
      const parsed: unknown = JSON.parse(readFileSync(this.file, 'utf8'))
      if (!parsed || typeof parsed !== 'object') throw new Error('not an object')
      const record = parsed as Partial<DatabaseShape>
      this.data = {
        version: DB_VERSION,
        users: Array.isArray(record.users) ? record.users : [],
        sessions: Array.isArray(record.sessions) ? record.sessions : [],
        invites: Array.isArray(record.invites) ? record.invites : [],
        resets: Array.isArray(record.resets) ? record.resets : [],
      }
    } catch (err) {
      // Never destroy a database we cannot read: keep it aside and start clean.
      const backup = `${this.file}.corrupt-${Date.now()}`
      renameSync(this.file, backup)
      console.error(`[db] could not read ${this.file} (${String(err)}); moved to ${backup}`)
      this.data = emptyDatabase()
      this.save()
    }
  }

  /** Atomic write: write a temp file, then rename it over the live document. */
  save(): void {
    const dir = dirname(this.file)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true, mode: 0o700 })
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, `${JSON.stringify(this.data, null, 2)}\n`, { mode: 0o600 })
    renameSync(tmp, this.file)
  }

  /* ------------------------------------------------------------- users */

  listUsers(): UserRecord[] {
    return this.data.users
  }

  findUserById(id: string): UserRecord | undefined {
    return this.data.users.find((user) => user.id === id)
  }

  findUserByEmail(email: string): UserRecord | undefined {
    const needle = email.trim().toLowerCase()
    return this.data.users.find((user) => user.email === needle)
  }

  insertUser(user: UserRecord): void {
    this.data.users.push(user)
    this.save()
  }

  updateUser(id: string, patch: Partial<UserRecord>): UserRecord | undefined {
    const index = this.data.users.findIndex((user) => user.id === id)
    if (index < 0) return undefined
    const next = { ...this.data.users[index], ...patch }
    this.data.users[index] = next
    this.save()
    return next
  }

  countEnabledAdmins(): number {
    return this.data.users.filter((user) => user.role === 'admin' && !user.disabled).length
  }

  /* ---------------------------------------------------------- sessions */

  insertSession(session: SessionRecord): void {
    this.data.sessions.push(session)
    this.save()
  }

  findSession(id: string): SessionRecord | undefined {
    return this.data.sessions.find((session) => session.id === id)
  }

  touchSession(id: string, at: string): void {
    const session = this.data.sessions.find((entry) => entry.id === id)
    if (!session) return
    session.lastSeenAt = at
    this.save()
  }

  deleteSession(id: string): void {
    const before = this.data.sessions.length
    this.data.sessions = this.data.sessions.filter((session) => session.id !== id)
    if (this.data.sessions.length !== before) this.save()
  }

  deleteSessionsForUser(userId: string): void {
    const before = this.data.sessions.length
    this.data.sessions = this.data.sessions.filter((session) => session.userId !== userId)
    if (this.data.sessions.length !== before) this.save()
  }

  pruneSessions(now: string): void {
    const before = this.data.sessions.length
    this.data.sessions = this.data.sessions.filter((session) => session.expiresAt > now)
    if (this.data.sessions.length !== before) this.save()
  }

  /* ----------------------------------------------------------- invites */

  insertInvite(invite: InviteRecord): void {
    this.data.invites.push(invite)
    this.save()
  }

  findInviteByTokenHash(tokenHash: string): InviteRecord | undefined {
    return this.data.invites.find((invite) => invite.tokenHash === tokenHash)
  }

  markInviteUsed(id: string, at: string): void {
    const invite = this.data.invites.find((entry) => entry.id === id)
    if (!invite) return
    invite.usedAt = at
    this.save()
  }

  pruneInvites(now: string): void {
    const before = this.data.invites.length
    this.data.invites = this.data.invites.filter(
      (invite) => invite.usedAt === null || invite.expiresAt > now,
    )
    if (this.data.invites.length !== before) this.save()
  }

  /* ----------------------------------------------------------- resets */

  insertReset(reset: ResetRecord): void {
    this.data.resets.push(reset)
    this.save()
  }

  findResetByTokenHash(tokenHash: string): ResetRecord | undefined {
    return this.data.resets.find((reset) => reset.tokenHash === tokenHash)
  }

  markResetUsed(id: string, at: string): void {
    const reset = this.data.resets.find((entry) => entry.id === id)
    if (!reset) return
    reset.usedAt = at
    this.save()
  }

  pruneResets(now: string): void {
    const before = this.data.resets.length
    this.data.resets = this.data.resets.filter(
      (reset) => reset.usedAt === null || reset.expiresAt > now,
    )
    if (this.data.resets.length !== before) this.save()
  }
}
