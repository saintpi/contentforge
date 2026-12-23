import { Icon } from './Icon'

/**
 * The daily pipeline, drawn as a schedule rail.
 *
 * Each stage carries the hour it happens at, so the day reads as a timeline
 * rather than as a checklist.
 */
export const STAGES = [
  { id: 'topic', label: 'Topic researched', time: '06:00' },
  { id: 'script', label: 'Script written', time: '06:02' },
  { id: 'voice', label: 'Voice recorded', time: '06:03' },
  { id: 'visuals', label: 'Visuals matched', time: '06:04' },
  { id: 'edit', label: 'Edited & captioned', time: '06:05' },
  { id: 'publish', label: 'Posted to YouTube', time: '09:00' },
] as const

export function StageRail({
  stage,
  className = '',
}: {
  /** How many stages are already complete. */
  stage: number
  className?: string
}) {
  return (
    <>
      {/* wide: a rail across the row */}
      <ol className={`hidden items-stretch sm:flex ${className}`}>
        {STAGES.map((s, i) => {
          const done = i < stage
          const active = i === stage
          return (
            <li key={s.id} className="flex min-w-0 flex-1 items-start gap-2">
              <div className="flex flex-col items-center">
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                    done
                      ? 'border-signal bg-signal text-signal-ink'
                      : active
                        ? 'border-signal/60 bg-signal/12 text-signal'
                        : 'border-line bg-panel-3 text-ink-3'
                  }`}
                >
                  {done ? (
                    <Icon name="check" size={11} />
                  ) : (
                    <span className="font-mono text-[9px]">{i + 1}</span>
                  )}
                </span>
                {i < STAGES.length - 1 ? (
                  <span
                    className={`mt-1 h-5 w-px ${done ? 'bg-signal/45' : 'bg-line'}`}
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-mono text-[10px] tabular-nums ${done ? 'text-signal' : 'text-ink-3'}`}>
                  {s.time}
                </p>
                <p
                  title={s.label}
                  className={`mt-0.5 line-clamp-2 text-[11px] leading-[1.15] ${
                    done ? 'text-ink' : active ? 'text-ink-2' : 'text-ink-3'
                  }`}
                >
                  {s.label}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      {/* narrow: a compact stepper */}
      <ol className={`flex flex-col gap-1.5 sm:hidden ${className}`}>
        {STAGES.map((s, i) => {
          const done = i < stage
          const active = i === stage
          return (
            <li key={s.id} className="flex items-center gap-2.5">
              <span
                className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full border ${
                  done
                    ? 'border-signal bg-signal text-signal-ink'
                    : active
                      ? 'border-signal/60 bg-signal/12 text-signal'
                      : 'border-line bg-panel-3 text-ink-3'
                }`}
                style={{ height: 18, width: 18 }}
              >
                {done ? <Icon name="check" size={10} /> : <span className="font-mono text-[8px]">{i + 1}</span>}
              </span>
              <span className={`font-mono text-[10.5px] tabular-nums ${done ? 'text-signal' : 'text-ink-3'}`}>
                {s.time}
              </span>
              <span
                className={`min-w-0 flex-1 truncate text-[12px] ${
                  done ? 'text-ink' : active ? 'text-ink-2' : 'text-ink-3'
                }`}
              >
                {s.label}
              </span>
            </li>
          )
        })}
      </ol>
    </>
  )
}
