import { useMemo, useState } from 'react'

import { Icon } from '../components/Icon'
import { RetentionMeter } from '../components/PerformanceSummary'
import { StatusPill } from '../components/StatusPill'
import { Button, Chip, EmptyState, Panel } from '../components/ui'
import { findStyle } from '../lib/data'
import { fmtClockInZone, fmtDay, fmtNumber, isoDate, parseIsoDate } from '../lib/format'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'
import type { ShortStatus } from '../lib/types'

const FILTERS: { id: ShortStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'in_review', label: 'Needs review' },
  { id: 'revision', label: 'Revision' },
  { id: 'approved', label: 'Approved' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'published', label: 'Posted' },
]

export function QueueView() {
  const { state, markPublished } = useStore()
  const [filter, setFilter] = useState<ShortStatus | 'all'>('all')

  const channel = state.channels.find((c) => c.id === state.activeChannelId) ?? state.channels[0]

  const shorts = useMemo(() => {
    if (!channel) return []
    return state.shorts
      .filter((s) => s.channelId === channel.id)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [state.shorts, channel])

  const visible = filter === 'all' ? shorts : shorts.filter((s) => s.status === filter)

  const counts = useMemo(() => {
    const out: Record<string, number> = { all: shorts.length }
    shorts.forEach((s) => {
      out[s.status] = (out[s.status] ?? 0) + 1
    })
    return out
  }, [shorts])

  if (!channel) {
    return (
      <EmptyState
        icon="tv"
        title="No channel yet"
        body="Create a channel to give the queue something to hold."
        action={
          <Button variant="primary" icon="plus" onClick={() => navigate('/channels')}>
            Set up a channel
          </Button>
        }
      />
    )
  }

  const today = isoDate(new Date())
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const key = isoDate(d)
    return { key, label: fmtDay(d), short: shorts.find((s) => s.date === key) }
  })

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">
            {channel.name}
          </p>
          <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
            Queue
          </h1>
          <p className="mt-1 text-[13px] text-ink-3">
            Every Short this channel has planned, what state it is in, and when it is held for.
          </p>
        </div>
        <Button variant="primary" icon="sparkle" onClick={() => navigate('/')}>
          Go to today
        </Button>
      </div>

      {/* ------------------------------------------------------- week strip */}
      <Panel className="mt-5">
        <div className="flex gap-2 overflow-x-auto px-3.5 py-3">
          {week.map((d) => {
            const isToday = d.key === today
            return (
              <div
                key={d.key}
                className={`min-w-[112px] flex-1 rounded-[var(--radius-sm)] border px-2.5 py-2 ${
                  isToday ? 'border-signal/45 bg-signal/8' : 'border-line bg-panel-2'
                }`}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                  {isToday ? 'Today' : d.label}
                </p>
                {d.short ? (
                  <>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-tight text-ink">
                      {d.short.title}
                    </p>
                    <div className="mt-1.5">
                      <StatusPill status={d.short.status} />
                    </div>
                  </>
                ) : (
                  <p className="mt-1.5 text-[11.5px] text-ink-3">Not planned</p>
                )}
              </div>
            )
          })}
        </div>
      </Panel>

      {/* ---------------------------------------------------------- filters */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <Chip key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)} count={counts[f.id]}>
            {f.label}
          </Chip>
        ))}
      </div>

      {/* ------------------------------------------------------------- list */}
      <div className="mt-4 space-y-2.5">
        {visible.length === 0 ? (
          <Panel>
            <EmptyState
              icon="queue"
              title="Nothing in this state"
              body="Change the filter, or plan another Short from today's screen."
              action={
                <Button icon="sparkle" onClick={() => navigate('/')}>
                  Open today
                </Button>
              }
            />
          </Panel>
        ) : (
          visible.map((s) => {
            const style = findStyle(s.styleId)
            return (
              <Panel key={s.id} bodyClassName="px-3.5 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/s/${s.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="hidden h-12 w-[27px] shrink-0 overflow-hidden rounded-[3px] border border-line bg-panel-3 sm:block">
                      {style.media ? (
                        <img src={style.media} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="block h-full w-full bg-[#ece8dd]" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-[14px] text-ink">{s.title}</span>
                        <StatusPill status={s.status} />
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] text-ink-3">{s.topic}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10.5px] text-ink-3">
                        <span>{fmtDay(parseIsoDate(s.date))}</span>
                        {s.scheduledFor ? (
                          <span className="inline-flex items-center gap-1 text-sky">
                            <Icon name="calendar" size={10} />
                            {fmtClockInZone(s.scheduledFor, channel.timezone)} {channel.timezone}
                          </span>
                        ) : null}
                        {s.publishedAt ? (
                          <span className="inline-flex items-center gap-1 text-signal">
                            <Icon name="youtube" size={10} />
                            posted
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-3">
                    {s.status === 'published' ? (
                      <span className="hidden items-center gap-3 sm:flex">
                        <span className="text-right">
                          <span className="block font-display text-[13px] text-ink">
                            {fmtNumber(s.views ?? 0)}
                          </span>
                          <span className="block text-[10px] uppercase tracking-[0.1em] text-ink-3">
                            views
                          </span>
                        </span>
                        <RetentionMeter value={s.retentionPct} />
                      </span>
                    ) : null}
                    {s.status === 'scheduled' ? (
                      <Button
                        size="sm"
                        icon="youtube"
                        onClick={() => markPublished(s.id)}
                        title="Marks this Short as posted in the local workspace only"
                      >
                        Simulate post
                      </Button>
                    ) : null}
                    <Button size="sm" onClick={() => navigate(`/s/${s.id}`)}>
                      Review
                    </Button>
                  </div>
                </div>
              </Panel>
            )
          })
        )}
      </div>
    </div>
  )
}
