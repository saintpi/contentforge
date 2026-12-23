import type { Channel, Short, WorkspacePrefs } from './types'

const KEY = 'contentforge.workspace.v2'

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

export function loadPersisted(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(KEY)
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
      KEY,
      JSON.stringify({ ...state, version: PERSIST_VERSION }),
    )
  } catch {
    /* Storage can be full or blocked — the app still works without it. */
  }
}

export function clearPersisted(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
