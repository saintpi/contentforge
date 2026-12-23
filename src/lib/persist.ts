import type { Channel, Short, WorkspacePrefs } from './types'

const KEY_PREFIX = 'contentforge.workspace.v2'
/**
 * The key every account used before workspaces were namespaced. It is read
 * once and handed to the first account that signs in, then removed.
 */
const LEGACY_KEY = 'contentforge.workspace.v2'

/** The account whose workspace is currently loaded and saved. */
let currentUserId = ''

export interface PersistedState {
  version: number
  channels: Channel[]
  shorts: Short[]
  activeChannelId: string
  prefs: WorkspacePrefs
}

export const PERSIST_VERSION = 2

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * Points the store at one account's workspace.
 *
 * The store reads and writes the workspace during its first render and every
 * state change, and it does not know about accounts, so the namespace lives
 * here as module state. Set it before the store mounts.
 */
export function setPersistUserId(userId: string): void {
  currentUserId = userId
}

export function getPersistUserId(): string {
  return currentUserId
}

/** Per-account key, so two accounts on one browser never share a workspace. */
function storageKey(): string {
  return currentUserId ? `${KEY_PREFIX}.${currentUserId}` : `${KEY_PREFIX}.anonymous`
}

/**
 * Moves the old shared workspace onto the first account that signs in, so the
 * existing demo data is not lost when the namespace is introduced.
 */
function migrateLegacyWorkspace(): void {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== PERSIST_VERSION) {
      window.localStorage.removeItem(LEGACY_KEY)
      return
    }
    window.localStorage.setItem(storageKey(), raw)
    window.localStorage.removeItem(LEGACY_KEY)
  } catch {
    /* Storage can be blocked — the app still works without it. */
  }
}

export function loadPersisted(): PersistedState | null {
  try {
    let raw = window.localStorage.getItem(storageKey())
    if (!raw) {
      migrateLegacyWorkspace()
      raw = window.localStorage.getItem(storageKey())
    }
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    if (parsed.version !== PERSIST_VERSION) return null
    if (!Array.isArray(parsed.channels) || !Array.isArray(parsed.shorts)) return null
    if (typeof parsed.activeChannelId !== 'string') return null
    if (!isRecord(parsed.prefs)) return null
    return parsed as unknown as PersistedState
  } catch {
    return null
  }
}

export function savePersisted(state: Omit<PersistedState, 'version'>): void {
  try {
    window.localStorage.setItem(
      storageKey(),
      JSON.stringify({ ...state, version: PERSIST_VERSION }),
    )
  } catch {
    /* Storage can be full or blocked — the app still works without it. */
  }
}

export function clearPersisted(): void {
  try {
    window.localStorage.removeItem(storageKey())
  } catch {
    /* ignore */
  }
}
