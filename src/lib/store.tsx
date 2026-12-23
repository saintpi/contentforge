import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'

import { DEFAULT_PREFS, SEED_CHANNELS, SEED_SHORTS } from './data'
import { createShort, regenerateContent } from './generate'
import { addDays, isoDate, zonedTimeToUtc } from './format'
import { clearPersisted, loadPersisted, savePersisted } from './persist'
import { StoreContext } from './storeContext'
import type { Store, StoreState } from './storeContext'
import type { Channel, Short, Toast, WorkspacePrefs } from './types'

type State = StoreState

type Action =
  | { type: 'set-active-channel'; id: string }
  | { type: 'add-channel'; channel: Channel }
  | { type: 'patch-channel'; id: string; patch: Partial<Channel> }
  | { type: 'remove-channel'; id: string }
  | { type: 'add-short'; short: Short }
  | { type: 'patch-short'; id: string; patch: Partial<Short> }
  | { type: 'remove-short'; id: string }
  | { type: 'push-toast'; toast: Toast }
  | { type: 'dismiss-toast'; id: string }
  | { type: 'patch-prefs'; patch: Partial<WorkspacePrefs> }
  | { type: 'reset' }

const uid = () => Math.random().toString(36).slice(2, 9)

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'set-active-channel':
      return { ...state, activeChannelId: action.id }
    case 'add-channel':
      return { ...state, channels: [...state.channels, action.channel] }
    case 'patch-channel':
      return {
        ...state,
        channels: state.channels.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)),
      }
    case 'remove-channel': {
      const channels = state.channels.filter((c) => c.id !== action.id)
      const shorts = state.shorts.filter((s) => s.channelId !== action.id)
      return {
        ...state,
        channels,
        shorts,
        activeChannelId:
          state.activeChannelId === action.id ? (channels[0]?.id ?? '') : state.activeChannelId,
      }
    }
    case 'add-short':
      return { ...state, shorts: [action.short, ...state.shorts] }
    case 'patch-short':
      return {
        ...state,
        shorts: state.shorts.map((s) => (s.id === action.id ? { ...s, ...action.patch } : s)),
      }
    case 'remove-short':
      return { ...state, shorts: state.shorts.filter((s) => s.id !== action.id) }
    case 'push-toast':
      return { ...state, toasts: [...state.toasts, action.toast].slice(-4) }
    case 'dismiss-toast':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) }
    case 'patch-prefs':
      return { ...state, prefs: { ...state.prefs, ...action.patch } }
    case 'reset':
      return {
        channels: SEED_CHANNELS,
        shorts: SEED_SHORTS,
        activeChannelId: SEED_CHANNELS[0].id,
        prefs: DEFAULT_PREFS,
        toasts: [],
      }
    default:
      return state
  }
}

function initState(): State {
  const persisted = loadPersisted()
  if (persisted && persisted.channels.length > 0) {
    return {
      channels: persisted.channels,
      shorts: persisted.shorts,
      activeChannelId: persisted.activeChannelId,
      prefs: persisted.prefs ?? DEFAULT_PREFS,
      toasts: [],
    }
  }
  return {
    channels: SEED_CHANNELS,
    shorts: SEED_SHORTS,
    activeChannelId: SEED_CHANNELS[0].id,
    prefs: DEFAULT_PREFS,
    toasts: [],
  }
}

/** The next publishing slot for a channel, in that channel's own timezone. */
export function nextSlotIso(channel: Channel, from: Date = new Date()): string {
  const today = isoDate(from)
  let candidate = zonedTimeToUtc(today, channel.postTime, channel.timezone)
  if (candidate.getTime() <= from.getTime()) {
    candidate = zonedTimeToUtc(isoDate(addDays(from, 1)), channel.postTime, channel.timezone)
  }
  return candidate.toISOString()
}

/** A believable view count for a simulated publish — deterministic per Short. */
function simulatedViews(shortId: string): number {
  let hash = 0
  for (let i = 0; i < shortId.length; i += 1) hash = (hash * 31 + shortId.charCodeAt(i)) >>> 0
  return 2400 + (hash % 34000)
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initState)
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t))
    },
    [],
  )

  useEffect(() => {
    savePersisted({
      channels: state.channels,
      shorts: state.shorts,
      activeChannelId: state.activeChannelId,
      prefs: state.prefs,
    })
  }, [state.channels, state.shorts, state.activeChannelId, state.prefs])

  const toast = useCallback((tone: Toast['tone'], title: string, detail?: string) => {
    const id = uid()
    dispatch({ type: 'push-toast', toast: { id, tone, title, detail } })
    const timer = window.setTimeout(() => dispatch({ type: 'dismiss-toast', id }), 4600)
    timers.current.push(timer)
  }, [])

  const dismissToast = useCallback((id: string) => {
    dispatch({ type: 'dismiss-toast', id })
  }, [])

  const setActiveChannel = useCallback((id: string) => {
    dispatch({ type: 'set-active-channel', id })
  }, [])

  const updatePrefs = useCallback((patch: Partial<WorkspacePrefs>) => {
    dispatch({ type: 'patch-prefs', patch })
  }, [])

  const addChannel = useCallback((channel: Channel) => {
    dispatch({ type: 'add-channel', channel })
    dispatch({ type: 'set-active-channel', id: channel.id })
    return channel.id
  }, [])

  const updateChannel = useCallback((id: string, patch: Partial<Channel>) => {
    dispatch({ type: 'patch-channel', id, patch })
  }, [])

  const removeChannel = useCallback((id: string) => {
    dispatch({ type: 'remove-channel', id })
  }, [])

  const setAutoPublish = useCallback(
    (channelId: string, on: boolean) => {
      const channel = state.channels.find((c) => c.id === channelId)
      if (!channel) return
      dispatch({ type: 'patch-channel', id: channelId, patch: { autoPublish: on } })

      if (on) {
        const when = nextSlotIso({ ...channel, autoPublish: true })
        state.shorts
          .filter((s) => s.channelId === channelId && s.status === 'approved')
          .forEach((s) => {
            dispatch({
              type: 'patch-short',
              id: s.id,
              patch: { status: 'scheduled', scheduledFor: when },
            })
          })
      }
    },
    [state.channels, state.shorts],
  )

  const generateShort = useCallback(
    (channelId: string, date: string) => {
      const channel = state.channels.find((c) => c.id === channelId)
      if (!channel) return ''

      const existing = state.shorts.find((s) => s.channelId === channelId && s.date === date)
      const usedTopics = state.shorts
        .filter((s) => s.channelId === channelId && s.id !== existing?.id)
        .map((s) => s.topic)

      if (existing) {
        dispatch({
          type: 'patch-short',
          id: existing.id,
          patch: regenerateContent(channel, usedTopics),
        })
        return existing.id
      }

      const short = createShort(channel, { date, usedTopics })
      dispatch({ type: 'add-short', short })
      return short.id
    },
    [state.channels, state.shorts],
  )

  const regenerateShort = useCallback(
    (id: string) => {
      const short = state.shorts.find((s) => s.id === id)
      if (!short) return
      const channel = state.channels.find((c) => c.id === short.channelId)
      if (!channel) return
      const usedTopics = state.shorts
        .filter((s) => s.channelId === short.channelId && s.id !== short.id)
        .map((s) => s.topic)
      dispatch({ type: 'patch-short', id, patch: regenerateContent(channel, usedTopics) })
    },
    [state.channels, state.shorts],
  )

  const updateShort = useCallback((id: string, patch: Partial<Short>) => {
    dispatch({ type: 'patch-short', id, patch })
  }, [])

  const approveShort = useCallback(
    (id: string) => {
      const short = state.shorts.find((s) => s.id === id)
      if (!short) return
      const channel = state.channels.find((c) => c.id === short.channelId)
      if (!channel) return

      if (channel.autoPublish) {
        const when = nextSlotIso(channel)
        dispatch({
          type: 'patch-short',
          id,
          patch: { status: 'scheduled', scheduledFor: when, stage: 5 },
        })
        toast(
          'success',
          'Approved — auto-publish took it',
          `Slot held for ${channel.postTime} ${channel.timezone}. Demo only: nothing is uploaded.`,
        )
        return
      }

      dispatch({ type: 'patch-short', id, patch: { status: 'approved', stage: 5 } })
      toast('success', 'Short approved', 'Pick a time to schedule it.')
    },
    [state.shorts, state.channels, toast],
  )

  const scheduleShort = useCallback(
    (id: string, when: string) => {
      dispatch({
        type: 'patch-short',
        id,
        patch: { status: 'scheduled', scheduledFor: when, stage: 5 },
      })
      toast('success', 'Scheduled', 'Saved locally. Demo only — nothing is uploaded to YouTube.')
    },
    [toast],
  )

  const requestRevision = useCallback(
    (id: string, notes: string) => {
      dispatch({ type: 'patch-short', id, patch: { status: 'revision', notes } })
      toast('warn', 'Sent back for revision', 'The Short stays in the queue until you rework it.')
    },
    [toast],
  )

  const markPublished = useCallback(
    (id: string) => {
      if (!state.shorts.some((s) => s.id === id)) return
      const views = simulatedViews(id)
      dispatch({
        type: 'patch-short',
        id,
        patch: {
          status: 'published',
          stage: 6,
          publishedAt: new Date().toISOString(),
          views,
          likes: Math.round(views * 0.07),
          retentionPct: 40 + (id.length * 7) % 38,
        },
      })
      toast(
        'info',
        'Simulated publish',
        'Marked as posted in this workspace. No video was uploaded anywhere.',
      )
    },
    [state.shorts, toast],
  )

  const resetWorkspace = useCallback(() => {
    clearPersisted()
    dispatch({ type: 'reset' })
    toast('info', 'Workspace reset', 'Seed channels and Shorts restored.')
  }, [toast])

  const value = useMemo<Store>(
    () => ({
      state,
      setActiveChannel,
      updatePrefs,
      addChannel,
      updateChannel,
      removeChannel,
      setAutoPublish,
      generateShort,
      regenerateShort,
      updateShort,
      approveShort,
      scheduleShort,
      requestRevision,
      markPublished,
      resetWorkspace,
      toast,
      dismissToast,
    }),
    [
      state,
      setActiveChannel,
      updatePrefs,
      addChannel,
      updateChannel,
      removeChannel,
      setAutoPublish,
      generateShort,
      regenerateShort,
      updateShort,
      approveShort,
      scheduleShort,
      requestRevision,
      markPublished,
      resetWorkspace,
      toast,
      dismissToast,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
