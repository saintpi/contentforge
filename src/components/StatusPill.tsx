import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Tag } from './ui'
import type { ShortStatus } from '../lib/types'

const META: Record<
  ShortStatus,
  { label: string; tint: 'default' | 'signal' | 'amber' | 'sky' | 'ember' | 'mint'; icon: IconName }
> = {
  in_review: { label: 'Needs review', tint: 'amber', icon: 'checklist' },
  revision: { label: 'Revision', tint: 'ember', icon: 'pencil' },
  approved: { label: 'Approved', tint: 'mint', icon: 'check' },
  scheduled: { label: 'Scheduled', tint: 'sky', icon: 'calendar' },
  published: { label: 'Posted', tint: 'signal', icon: 'youtube' },
}

export function StatusPill({ status, className = '' }: { status: ShortStatus; className?: string }) {
  const meta = META[status]
  return (
    <Tag icon={meta.icon} tint={meta.tint} className={className}>
      {meta.label}
    </Tag>
  )
}

export function statusMeta(status: ShortStatus) {
  return META[status]
}

export function StatusDot({ status }: { status: ShortStatus }) {
  const color =
    status === 'published'
      ? 'bg-signal'
      : status === 'scheduled'
        ? 'bg-sky'
        : status === 'approved'
          ? 'bg-mint'
          : status === 'revision'
            ? 'bg-ember'
            : 'bg-amber'
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${color}`} />
}

export function StageIcon({ done, active }: { done: boolean; active: boolean }) {
  if (done) {
    return (
      <span className="grid h-4 w-4 place-items-center rounded-full bg-signal text-signal-ink">
        <Icon name="check" size={10} />
      </span>
    )
  }
  return (
    <span
      className={`h-4 w-4 rounded-full border ${
        active ? 'border-signal/60 bg-signal/15' : 'border-line bg-panel-3'
      }`}
    />
  )
}
