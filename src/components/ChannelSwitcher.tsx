import { useEffect, useRef, useState } from 'react'

import { Icon } from './Icon'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'
import { findStyle } from '../lib/data'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Channel switcher. Every channel keeps its own niche, voice, style and
 * schedule, so switching is a single click from anywhere in the studio.
 */
export function ChannelSwitcher() {
  const { state, setActiveChannel } = useStore()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const active = state.channels.find((c) => c.id === state.activeChannelId) ?? state.channels[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!active) return null

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-9 max-w-[230px] items-center gap-2 rounded-[var(--radius-sm)] border border-line bg-panel-2 pl-1.5 pr-2 transition-colors hover:border-ink-3 sm:max-w-none"
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[var(--radius-xs)] bg-signal/15 font-display text-[10px] font-semibold text-signal">
          {initials(active.name)}
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate font-display text-[12.5px] leading-tight text-ink">
            {active.name}
          </span>
          <span className="hidden truncate text-[10.5px] leading-tight text-ink-3 sm:block">
            {active.niche}
          </span>
        </span>
        <Icon name="chevronDown" size={13} className="shrink-0 text-ink-3" />
      </button>

      {open ? (
        <div
          role="listbox"
          className="cf-panel-lit absolute left-0 top-[calc(100%+6px)] z-30 w-[300px] overflow-hidden rounded-[var(--radius-md)] border border-line bg-panel shadow-[0_24px_60px_-30px_rgba(0,0,0,1)]"
        >
          <p className="border-b border-line-soft px-3 py-2 text-[10.5px] font-display uppercase tracking-[0.15em] text-ink-3">
            Channels
          </p>
          <ul className="max-h-[320px] overflow-y-auto p-1.5">
            {state.channels.map((c) => {
              const isActive = c.id === active.id
              const style = findStyle(c.styleId)
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveChannel(c.id)
                      setOpen(false)
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-[var(--radius-xs)] px-2 py-2 text-left transition-colors ${
                      isActive ? 'bg-signal/10' : 'hover:bg-panel-2'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[var(--radius-xs)] font-display text-[10px] font-semibold ${
                        isActive ? 'bg-signal text-signal-ink' : 'bg-panel-3 text-ink-2'
                      }`}
                    >
                      {initials(c.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[12.5px] text-ink">
                        {c.name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-3">
                        {c.niche} · {style.name}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${c.autoPublish ? 'bg-signal' : 'bg-amber'}`}
                        />
                        <span className="font-mono text-[10px] text-ink-3">
                          {c.autoPublish ? 'Auto-publish' : 'Review first'} · {c.postTime}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate('/channels')
            }}
            className="flex w-full items-center gap-2 border-t border-line-soft px-3 py-2.5 text-left text-[12px] font-display text-ink-2 transition-colors hover:bg-panel-2 hover:text-ink"
          >
            <Icon name="settings" size={13} />
            Manage channels
          </button>
        </div>
      ) : null}
    </div>
  )
}
