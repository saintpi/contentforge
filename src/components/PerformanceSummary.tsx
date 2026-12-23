import { Icon } from './Icon'
import { Panel, SegmentedMeter, Stat } from './ui'
import { fmtNumber } from '../lib/format'
import type { Short } from '../lib/types'

/**
 * A 30-day read on one channel: how much went out, how it performed and what
 * the retention looked like.
 */
export function PerformanceSummary({
  shorts,
  className = '',
}: {
  shorts: Short[]
  className?: string
}) {
  const cutoff = Date.now() - 30 * 86400000
  const published = shorts
    .filter((s) => s.status === 'published' && s.publishedAt && new Date(s.publishedAt).getTime() >= cutoff)
    .sort((a, b) => new Date(a.publishedAt!).getTime() - new Date(b.publishedAt!).getTime())

  const totalViews = published.reduce((sum, s) => sum + (s.views ?? 0), 0)
  const avgViews = published.length ? Math.round(totalViews / published.length) : 0
  const avgRetention = published.length
    ? Math.round(published.reduce((sum, s) => sum + (s.retentionPct ?? 0), 0) / published.length)
    : 0
  const maxViews = Math.max(1, ...published.map((s) => s.views ?? 0))

  return (
    <Panel
      title="Last 30 days"
      action={
        <span className="shrink-0 font-mono text-[10.5px] text-ink-3">
          {published.length} posted
        </span>
      }
      className={className}
    >
      <div className="px-3.5 py-3">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Views" value={fmtNumber(totalViews)} hint="total" />
          <Stat label="Avg / Short" value={fmtNumber(avgViews)} hint="per post" />
          <Stat
            label="Retention"
            value={`${avgRetention}%`}
            hint="avg watched"
            tint={avgRetention >= 55 ? 'var(--color-signal)' : 'var(--color-amber)'}
          />
        </div>

        {published.length > 0 ? (
          <>
            <div className="mt-3.5 flex h-14 items-end gap-1.5 border-t border-line-soft pt-3">
              {published.map((s) => {
                const pct = Math.max(6, ((s.views ?? 0) / maxViews) * 100)
                return (
                  <div key={s.id} className="group relative flex-1">
                    <div
                      className="w-full rounded-t-[2px] bg-signal/70 transition-colors group-hover:bg-signal"
                      style={{ height: `${pct * 0.42}px` }}
                    />
                    <span className="sr-only">
                      {s.title}: {fmtNumber(s.views ?? 0)} views
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-ink-3">
                oldest
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-ink-3">
                <Icon name="trend" size={11} />
                newest
              </span>
            </div>
          </>
        ) : (
          <p className="mt-3.5 border-t border-line-soft pt-3 text-[12.5px] text-ink-3">
            Nothing posted in the last 30 days yet.
          </p>
        )}
      </div>
    </Panel>
  )
}

/** A compact retention read for a single Short. */
export function RetentionMeter({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="font-mono text-[11px] text-ink-3">—</span>
  }
  return (
    <span className="inline-flex items-center gap-2">
      <SegmentedMeter
        value={value}
        segments={14}
        color={value >= 55 ? 'var(--color-signal)' : 'var(--color-amber)'}
      />
      <span className="font-mono text-[11px] text-ink-2">{value}%</span>
    </span>
  )
}
