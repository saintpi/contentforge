import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

import { Icon } from './Icon'
import type { IconName } from './Icon'

/* ------------------------------------------------------------------ button */

type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'quiet'
type Size = 'sm' | 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  primary:
    'bg-signal text-signal-ink hover:bg-signal-2 active:bg-signal-2 shadow-[0_8px_20px_-12px_rgba(217,244,91,0.9)]',
  outline: 'border border-line bg-panel-2 text-ink hover:border-ink-3 hover:bg-panel-3',
  ghost: 'text-ink-2 hover:text-ink hover:bg-panel-2',
  danger: 'border border-ember/40 text-ember hover:bg-ember/10',
  quiet: 'bg-panel-3 text-ink-2 hover:text-ink hover:bg-line',
}

const SIZE: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-[12px] gap-1.5 rounded-[var(--radius-xs)]',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[var(--radius-sm)]',
  lg: 'h-11 px-5 text-[14px] gap-2 rounded-[var(--radius-md)]',
}

export function Button({
  variant = 'outline',
  size = 'md',
  icon,
  iconRight,
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  icon?: IconName
  iconRight?: IconName
}) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex shrink-0 items-center justify-center font-display font-medium tracking-tight transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 13 : 15} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 13 : 15} /> : null}
    </button>
  )
}

export function IconButton({
  icon,
  label,
  active = false,
  size = 18,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName
  label: string
  active?: boolean
  size?: number
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      {...rest}
      className={`inline-grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-xs)] transition-colors duration-150 ${
        active
          ? 'bg-signal/12 text-signal ring-1 ring-signal/35'
          : 'text-ink-2 hover:bg-panel-3 hover:text-ink'
      } disabled:pointer-events-none disabled:opacity-35 ${className}`}
    >
      <Icon name={icon} size={size} />
    </button>
  )
}

/* -------------------------------------------------------------------- chip */

export function Chip({
  active = false,
  icon,
  children,
  onClick,
  count,
}: {
  active?: boolean
  icon?: IconName
  children: ReactNode
  onClick?: () => void
  count?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] border px-2.5 text-[12px] font-display transition-colors duration-150 ${
        active
          ? 'border-signal/45 bg-signal/12 text-signal'
          : 'border-line bg-panel-2 text-ink-2 hover:border-ink-3 hover:text-ink'
      }`}
    >
      {icon ? <Icon name={icon} size={13} /> : null}
      {children}
      {count !== undefined ? (
        <span className="font-mono text-[11px] text-ink-3">{count}</span>
      ) : null}
    </button>
  )
}

/** A static label. Unlike Chip it is not interactive. */
export function Tag({
  icon,
  children,
  tint = 'default',
  className = '',
}: {
  icon?: IconName
  children: ReactNode
  tint?: 'default' | 'signal' | 'amber' | 'sky' | 'ember' | 'mint'
  className?: string
}) {
  const TINT: Record<string, string> = {
    default: 'border-line bg-panel-2 text-ink-2',
    signal: 'border-signal/35 bg-signal/10 text-signal',
    amber: 'border-amber/35 bg-amber/10 text-amber',
    sky: 'border-sky/35 bg-sky/10 text-sky',
    ember: 'border-ember/35 bg-ember/10 text-ember',
    mint: 'border-mint/35 bg-mint/10 text-mint',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border px-2 py-1 text-[11px] font-display ${TINT[tint]} ${className}`}
    >
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ inputs */

export function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-display uppercase tracking-[0.13em] text-ink-3">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-[12px] leading-snug text-ink-3">{hint}</span> : null}
    </label>
  )
}

export function TextInput({
  icon,
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { icon?: IconName }) {
  return (
    <span className="relative block">
      {icon ? (
        <Icon
          name={icon}
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
        />
      ) : null}
      <input
        {...rest}
        className={`h-10 w-full rounded-[var(--radius-sm)] border border-line bg-panel-2 text-[13px] text-ink placeholder:text-ink-3 focus:border-signal/50 focus:outline-none ${
          icon ? 'pl-9 pr-3' : 'px-3'
        } ${className}`}
      />
    </span>
  )
}

export function Textarea({
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...rest}
      className={`w-full resize-y rounded-[var(--radius-sm)] border border-line bg-panel-2 px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-ink-3 focus:border-signal/50 focus:outline-none ${className}`}
    />
  )
}

export function Select({
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block">
      <select
        {...rest}
        className={`h-10 w-full appearance-none rounded-[var(--radius-sm)] border border-line bg-panel-2 pl-3 pr-8 text-[13px] text-ink focus:border-signal/50 focus:outline-none ${className}`}
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3"
      />
    </span>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex w-full items-start gap-3 text-left"
    >
      <span
        className={`mt-0.5 flex shrink-0 items-center rounded-full border px-[3px] transition-colors duration-200 ${
          checked ? 'border-signal/50 bg-signal/25' : 'border-line bg-panel-3'
        }`}
        style={{ height: 18, width: 32 }}
      >
        <span
          className={`h-3 w-3 rounded-full transition-transform duration-200 ${
            checked ? 'translate-x-3.5 bg-signal' : 'translate-x-0 bg-ink-3'
          }`}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-display text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[12px] leading-snug text-ink-3">{description}</span>
        ) : null}
      </span>
    </button>
  )
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  suffix,
}: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (next: number) => void
  label: string
  suffix?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[12px] text-ink-2">{label}</span>
        <span className="font-mono text-[12px] text-ink">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{
          background: `linear-gradient(to right, var(--color-signal) ${pct}%, var(--color-line) ${pct}%)`,
          borderRadius: 999,
          height: 3,
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------- segmented meters */

/** The signature element: numbers are read like studio gear, not like badges. */
export function SegmentedMeter({
  value,
  segments = 20,
  color = 'var(--color-signal)',
  className = '',
  dimmed = false,
}: {
  value: number
  segments?: number
  color?: string
  className?: string
  dimmed?: boolean
}) {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * segments)
  return (
    <span
      className={`flex items-end gap-[2px] ${className}`}
      role="img"
      aria-label={`${Math.round(value)} out of 100`}
    >
      {Array.from({ length: segments }, (_, i) => {
        const on = i < filled
        const height = 5 + Math.round((i / segments) * 7)
        return (
          <span
            key={i}
            style={{
              width: 3,
              height,
              borderRadius: 1,
              background: on ? color : 'var(--color-line)',
              opacity: on ? (dimmed ? 0.55 : 1) : 1,
            }}
          />
        )
      })}
    </span>
  )
}

/* ------------------------------------------------------------------ layout */

export function Panel({
  title,
  action,
  children,
  className = '',
  bodyClassName = '',
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section
      className={`cf-panel-lit overflow-hidden rounded-[var(--radius-md)] border border-line bg-panel ${className}`}
    >
      {title ? (
        <header className="flex h-11 items-center justify-between gap-2 border-b border-line-soft px-3.5">
          <h3 className="truncate font-display text-[12px] font-medium uppercase tracking-[0.14em] text-ink-2">
            {title}
          </h3>
          {action}
        </header>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}

export function Stat({
  label,
  value,
  hint,
  tint,
}: {
  label: string
  value: ReactNode
  hint?: string
  tint?: string
}) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[11px] font-display uppercase tracking-[0.12em] text-ink-3">
        {label}
      </p>
      <p
        className="mt-1 font-display text-[19px] font-semibold leading-none tracking-tight"
        style={{ color: tint ?? 'var(--color-ink)' }}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-[11.5px] text-ink-3">{hint}</p> : null}
    </div>
  )
}

export function OptionCard({
  selected,
  onSelect,
  icon,
  title,
  body,
  meta,
  className = '',
}: {
  selected: boolean
  onSelect: () => void
  icon?: IconName
  title: string
  body?: string
  meta?: string
  className?: string
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-[var(--radius-sm)] border px-3 py-2.5 text-left transition-colors ${
        selected
          ? 'border-signal/45 bg-signal/8'
          : 'border-line bg-panel-2 hover:border-ink-3 hover:bg-panel-3'
      } ${className}`}
    >
      {icon ? (
        <Icon
          name={icon}
          size={15}
          className={`mt-0.5 shrink-0 ${selected ? 'text-signal' : 'text-ink-3'}`}
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span
            className={`truncate font-display text-[13px] ${selected ? 'text-ink' : 'text-ink-2'}`}
          >
            {title}
          </span>
          {meta ? <span className="shrink-0 font-mono text-[10.5px] text-ink-3">{meta}</span> : null}
        </span>
        {body ? (
          <span className="mt-0.5 block text-[12px] leading-snug text-ink-3">{body}</span>
        ) : null}
      </span>
    </button>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: IconName
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-full border border-line bg-panel-2 text-ink-3">
        <Icon name={icon} size={20} />
      </span>
      <h3 className="font-display text-[16px] font-medium text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-3">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-[var(--radius-sm)] bg-panel-3 ${className}`} />
}
