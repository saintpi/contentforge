import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { AboutDialog } from './AboutDialog'
import { ChannelSwitcher } from './ChannelSwitcher'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Modal } from './Modal'
import { Button, IconButton, Tag } from './ui'
import { navigate, useRoute } from '../lib/router'
import { useAuth } from '../lib/authContext'
import { useStore } from '../lib/useStore'
import { findStyle } from '../lib/data'
import { fmtDay, isoDate } from '../lib/format'
import { applyTheme, getStoredTheme } from '../lib/theme'
import type { Theme } from '../lib/theme'

/* ------------------------------------------------------------------- mark */

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-[var(--radius-xs)] bg-signal">
        <span className="absolute inset-0 rounded-[var(--radius-xs)] bg-gradient-to-br from-white/45 to-transparent" />
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2.4" y="3.2" width="11.2" height="9.6" rx="2.2" fill="none" stroke="#10130a" strokeWidth="1.5" />
          <path d="m6.9 6.4 4 1.6-4 1.6z" fill="#10130a" />
        </svg>
      </span>
      {compact ? null : (
        <span className="font-display text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
          Content<span className="text-signal">Forge</span>
        </span>
      )}
    </span>
  )
}

/* ------------------------------------------------------------------ toasts */

function Toaster() {
  const { state, dismissToast } = useStore()
  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-40 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {state.toasts.map((t) => {
        const tone =
          t.tone === 'success'
            ? { border: 'border-signal/35', icon: 'check' as IconName, tint: 'text-signal' }
            : t.tone === 'warn'
              ? { border: 'border-amber/40', icon: 'alert' as IconName, tint: 'text-amber' }
              : { border: 'border-line', icon: 'info' as IconName, tint: 'text-ink-2' }
        return (
          <div
            key={t.id}
            className={`cf-rise pointer-events-auto flex items-start gap-2.5 rounded-[var(--radius-sm)] border ${tone.border} bg-panel-2/95 px-3 py-2.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,1)] backdrop-blur`}
          >
            <Icon name={tone.icon} size={15} className={`mt-0.5 shrink-0 ${tone.tint}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-display text-ink">{t.title}</p>
              {t.detail ? <p className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{t.detail}</p> : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
              className="-mr-0.5 -mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded text-ink-3 hover:bg-panel-3 hover:text-ink"
            >
              <Icon name="close" size={13} />
            </button>
          </div>
        )
      })}
    </div>
  )
}

/* --------------------------------------------------------- command palette */

interface Command {
  id: string
  label: string
  hint: string
  icon: IconName
  run: () => void
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setActiveChannel } = useStore()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo<Command[]>(() => {
    const out: Command[] = [
      { id: 'today', label: "Go to today's Short", hint: 'Review and schedule', icon: 'sparkle', run: () => navigate('/') },
      { id: 'queue', label: 'Go to the queue', hint: 'All Shorts by state', icon: 'queue', run: () => navigate('/queue') },
      { id: 'channels', label: 'Manage channels', hint: 'Niche, voice, schedule', icon: 'tv', run: () => navigate('/channels') },
      { id: 'settings', label: 'Workspace settings', hint: 'Defaults and publishing', icon: 'settings', run: () => navigate('/settings') },
      { id: 'empire', label: 'Clip Empire', hint: 'Pro module', icon: 'crown', run: () => navigate('/clip-empire') },
    ]
    state.channels.forEach((c) => {
      out.push({
        id: `ch-${c.id}`,
        label: c.name,
        hint: `Switch to ${c.niche}`,
        icon: 'tv',
        run: () => {
          setActiveChannel(c.id)
          navigate('/')
        },
      })
    })
    state.shorts.slice(0, 40).forEach((s) => {
      out.push({
        id: `s-${s.id}`,
        label: s.title,
        hint: s.topic,
        icon: 'film',
        run: () => navigate(`/s/${s.id}`),
      })
    })
    return out
  }, [state.channels, state.shorts, setActiveChannel])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands.slice(0, 9)
    return commands.filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(q)).slice(0, 9)
  }, [commands, query])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    if (open) {
      setQuery('')
      window.setTimeout(() => inputRef.current?.focus(), 40)
    }
  }, [open])

  if (!open) return null

  return (
    <Modal open={open} onClose={onClose} title="Command palette" width={560}>
      <div className="-mx-1">
        <div className="relative">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(results.length - 1, a + 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(0, a - 1))
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                const cmd = results[active]
                if (cmd) {
                  cmd.run()
                  onClose()
                }
              }
            }}
            placeholder="Search channels, Shorts and actions…"
            aria-label="Search commands"
            className="h-11 w-full rounded-[var(--radius-sm)] border border-line bg-panel-2 pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-3 focus:border-signal/50 focus:outline-none"
          />
        </div>
        <ul className="mt-3 space-y-0.5">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-[13px] text-ink-3">Nothing matches “{query}”.</li>
          ) : null}
          {results.map((cmd, i) => (
            <li key={cmd.id}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  cmd.run()
                  onClose()
                }}
                className={`flex w-full items-center gap-3 rounded-[var(--radius-xs)] px-3 py-2.5 text-left transition-colors ${
                  i === active ? 'bg-signal/12 text-ink' : 'text-ink-2 hover:bg-panel-2'
                }`}
              >
                <Icon name={cmd.icon} size={15} className={i === active ? 'text-signal' : 'text-ink-3'} />
                <span className="min-w-0 flex-1 truncate text-[13px] font-display">{cmd.label}</span>
                <span className="shrink-0 truncate font-mono text-[11px] text-ink-3">{cmd.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}

/* ---------------------------------------------------------- shortcuts sheet */

const SHORTCUTS: [string, string][] = [
  ['⌘ K', 'Command palette'],
  ['?', 'This sheet'],
  ['G then T', "Go to today's Short"],
  ['G then Q', 'Go to the queue'],
  ['G then C', 'Go to channels'],
]

function ShortcutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      description="ContentForge is built to be driven without the mouse."
      width={460}
    >
      <dl className="divide-y divide-line-soft">
        {SHORTCUTS.map(([key, what]) => (
          <div key={key} className="flex items-center justify-between py-2.5">
            <dt className="text-[13px] text-ink-2">{what}</dt>
            <dd>
              <kbd className="rounded-[var(--radius-xs)] border border-line bg-panel-2 px-2 py-1 font-mono text-[11px] text-ink">
                {key}
              </kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}

/* ----------------------------------------------------------- account menu */

function AccountMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (container.current && !container.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) return null

  return (
    <div className="relative shrink-0" ref={container}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.email}`}
        title={user.email}
        className="grid h-8 w-8 place-items-center rounded-full border border-signal/40 bg-signal/12 font-display text-[12px] uppercase text-signal transition-colors hover:bg-signal/20"
      >
        {user.email.slice(0, 1)}
      </button>

      {open ? (
        <div
          role="menu"
          className="cf-panel-lit absolute right-0 top-10 z-50 w-[238px] rounded-[var(--radius-sm)] border border-line bg-panel p-1.5 shadow-xl"
        >
          <div className="px-2.5 py-2">
            <p className="truncate font-display text-[12.5px] text-ink">{user.email}</p>
            <p className="mt-0.5 truncate text-[11px] text-ink-3">
              {user.name} · {user.role}
            </p>
          </div>
          <div className="my-1 h-px bg-line-soft" />
          {user.role === 'admin' ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                navigate('/team')
              }}
              className="flex w-full items-center gap-2 rounded-[var(--radius-xs)] px-2.5 py-2 text-left text-[12.5px] text-ink-2 transition-colors hover:bg-panel-2 hover:text-ink"
            >
              <Icon name="shield" size={14} />
              Team &amp; access
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void signOut()
            }}
            className="flex w-full items-center gap-2 rounded-[var(--radius-xs)] px-2.5 py-2 text-left text-[12.5px] text-ink-2 transition-colors hover:bg-panel-2 hover:text-ink"
          >
            <Icon name="lock" size={14} />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  )
}

/* --------------------------------------------------------------- app shell */

export function AppShell({ children }: { children: ReactNode }) {
  const { state, generateShort, toast } = useStore()
  const { user } = useAuth()
  const route = useRoute()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(getStoredTheme)
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const onTeam = hash.replace(/^#/, '').startsWith('/team')

  const active = state.channels.find((c) => c.id === state.activeChannelId) ?? state.channels[0]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
        return
      }
      if (typing) return
      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setDrawerOpen(false)
  }, [route.name])

  const navItems: { label: string; icon: IconName; to: string; active: boolean }[] = [
    { label: 'Today', icon: 'sparkle', to: '/', active: route.name === 'today' },
    { label: 'Queue', icon: 'queue', to: '/queue', active: route.name === 'queue' },
    { label: 'Channels', icon: 'tv', to: '/channels', active: route.name === 'channels' },
    { label: 'Settings', icon: 'settings', to: '/settings', active: route.name === 'settings' },
  ]

  const runGenerate = () => {
    if (!active) return
    generateShort(active.id, isoDate(new Date()))
    navigate('/')
    toast('info', "Today's Short is ready", 'Topic, script, visuals and voice plan were generated locally.')
  }

  const rail = (
    <div className="flex h-full flex-col bg-panel">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line-soft px-4">
        <Wordmark />
        <IconButton
          icon="close"
          label="Close menu"
          className="lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      </div>

      <div className="px-3 pt-3">
        <Button variant="primary" size="md" icon="sparkle" className="w-full" onClick={runGenerate}>
          Generate today's Short
        </Button>
      </div>

      <nav className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
        <ul className="space-y-0.5">
          {navItems.map((item) => (
            <li key={item.to}>
              <button
                type="button"
                onClick={() => navigate(item.to)}
                aria-current={item.active ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2.5 py-2 text-left text-[13px] font-display transition-colors ${
                  item.active ? 'cf-rail bg-signal/8 pl-4 text-ink' : 'text-ink-2 hover:bg-panel-2 hover:text-ink'
                }`}
              >
                <Icon name={item.icon} size={15} className={item.active ? 'text-signal' : ''} />
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-6 px-2.5">
          <p className="text-[10.5px] font-display uppercase tracking-[0.16em] text-ink-3">Modules</p>
        </div>
        <ul className="mt-2 space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() => navigate('/clip-empire')}
              aria-current={route.name === 'clip-empire' ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2.5 py-2 text-left text-[13px] font-display transition-colors ${
                route.name === 'clip-empire'
                  ? 'cf-rail bg-signal/8 pl-4 text-ink'
                  : 'text-ink-2 hover:bg-panel-2 hover:text-ink'
              }`}
            >
              <Icon name="crown" size={15} className={route.name === 'clip-empire' ? 'text-signal' : ''} />
              Clip Empire
              <span className="ml-auto rounded-[3px] border border-amber/35 bg-amber/10 px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-amber">
                Pro
              </span>
            </button>
          </li>
          {user?.role === 'admin' ? (
            <li>
              <button
                type="button"
                onClick={() => navigate('/team')}
                aria-current={onTeam ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2.5 py-2 text-left text-[13px] font-display transition-colors ${
                  onTeam
                    ? 'cf-rail bg-signal/8 pl-4 text-ink'
                    : 'text-ink-2 hover:bg-panel-2 hover:text-ink'
                }`}
              >
                <Icon name="shield" size={15} className={onTeam ? 'text-signal' : ''} />
                Team
              </button>
            </li>
          ) : null}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-line-soft p-3">
        {active ? (
          <div className="mb-2 rounded-[var(--radius-sm)] border border-line bg-panel-2 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-display text-[12px] text-ink">{active.name}</span>
              <Tag tint={active.plan === 'pro' ? 'amber' : 'default'}>{active.plan}</Tag>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-ink-3">
              {findStyle(active.styleId).name} · posts {active.postTime} {active.timezone}
            </p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-[var(--radius-xs)] px-2 py-1.5 text-left text-[12px] text-ink-3 transition-colors hover:bg-panel-2 hover:text-ink"
        >
          <Icon name="keyboard" size={14} />
          Shortcuts
          <kbd className="ml-auto rounded-[var(--radius-xs)] border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px]">
            ?
          </kbd>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-full bg-void">
      <aside className="hidden w-[248px] shrink-0 border-r border-line lg:block">{rail}</aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-void/75 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[268px] border-r border-line shadow-2xl">
            {rail}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel/60 px-3 backdrop-blur sm:gap-3 sm:px-5">
          <IconButton
            icon="grid"
            label="Open menu"
            className="lg:hidden"
            onClick={() => setDrawerOpen(true)}
          />
          <div className="hidden sm:block">
            <Wordmark compact />
          </div>

          <div className="ml-0 min-w-0 flex-1 sm:ml-2">
            <ChannelSwitcher />
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search"
            className="hidden h-8 items-center gap-2 rounded-[var(--radius-xs)] border border-line bg-panel-2 px-2.5 text-[12px] text-ink-3 transition-colors hover:border-ink-3 hover:text-ink-2 sm:flex sm:min-w-[190px]"
          >
            <Icon name="search" size={14} />
            <span className="hidden flex-1 text-left lg:inline">Search or jump to…</span>
            <kbd className="hidden rounded-[var(--radius-xs)] border border-line bg-panel-3 px-1.5 py-0.5 font-mono text-[10px] lg:inline">
              ⌘K
            </kbd>
          </button>

          <IconButton
            icon={theme === 'dark' ? 'sun' : 'moon'}
            label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          />

          <AccountMenu />

          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            title="What this build actually does"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-xs)] border border-amber/40 bg-amber/10 px-2 text-[11px] font-display uppercase tracking-[0.1em] text-amber transition-colors hover:bg-amber/15"
          >
            <Icon name="info" size={13} />
            <span className="hidden sm:inline">Local demo</span>
          </button>

          <IconButton
            icon="keyboard"
            label="Keyboard shortcuts"
            onClick={() => setShortcutsOpen(true)}
            className="hidden sm:inline-grid"
          />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      <Toaster />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ShortcutSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}

export { fmtDay }
