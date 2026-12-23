import { createContext } from 'react'

import type { Channel, Short, Toast, WorkspacePrefs } from './types'

export interface StoreState {
  channels: Channel[]
  shorts: Short[]
  activeChannelId: string
  prefs: WorkspacePrefs
  toasts: Toast[]
}

export interface Store {
  state: StoreState
  setActiveChannel: (id: string) => void
  updatePrefs: (patch: Partial<WorkspacePrefs>) => void
  addChannel: (channel: Channel) => string
  updateChannel: (id: string, patch: Partial<Channel>) => void
  removeChannel: (id: string) => void
  setAutoPublish: (channelId: string, on: boolean) => void
  /** Creates (or regenerates) the Short that belongs to a channel on a date. */
  generateShort: (channelId: string, date: string) => string
  regenerateShort: (id: string) => void
  updateShort: (id: string, patch: Partial<Short>) => void
  approveShort: (id: string) => void
  scheduleShort: (id: string, when: string) => void
  requestRevision: (id: string, notes: string) => void
  markPublished: (id: string) => void
  resetWorkspace: () => void
  toast: (tone: Toast['tone'], title: string, detail?: string) => void
  dismissToast: (id: string) => void
}

/**
 * The context object lives in its own module so that hot-reloading the
 * provider never swaps the context identity out from under its consumers.
 */
export const StoreContext = createContext<Store | null>(null)
