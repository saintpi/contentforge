export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

/** 0:42 — compact duration for chips and cards. */
export function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** 42s · 1m 04s — human duration used in prose. */
export function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  return `${m}m ${String(s % 60).padStart(2, '0')}s`
}

/** 12.4K · 1.2M — compact counts for performance tiles. */
export function fmtNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`
  return String(value)
}

/** Mon 21 Dec */
export function fmtDay(date: Date): string {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Monday, 21 December */
export function fmtLongDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

/** Local calendar day as YYYY-MM-DD, without a UTC round trip. */
export function isoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parse YYYY-MM-DD into a local Date at midnight. */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** 09:00 in the given IANA timezone. */
export function fmtClockInZone(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timezone,
  }).format(new Date(iso))
}

/** UTC−04:00 — reads as a slot on the schedule rail. */
export function zoneOffsetLabel(timezone: string): string {
  const part = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    timeZoneName: 'longOffset',
  })
    .formatToParts(new Date())
    .find((p) => p.type === 'timeZoneName')
  return part?.value.replace('GMT', 'UTC') ?? 'UTC'
}

/** Minutes offset of a zone from UTC at a given instant. */
export function zoneOffsetMinutes(date: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0')
  const asUTC = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') % 24,
    get('minute'),
    get('second'),
  )
  return Math.round((asUTC - date.getTime()) / 60000)
}

/** Turn a wall-clock time in a zone into the instant it actually happens. */
export function zonedTimeToUtc(day: string, time: string, timezone: string): Date {
  const guess = new Date(`${day}T${time}:00Z`)
  const first = zoneOffsetMinutes(guess, timezone)
  let ts = guess.getTime() - first * 60000
  const second = zoneOffsetMinutes(new Date(ts), timezone)
  if (second !== first) ts = guess.getTime() - second * 60000
  return new Date(ts)
}

export const relativeTime = (iso: string): string => {
  const then = new Date(iso).getTime()
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** "in 3h" / "2d ago" for schedule slots. */
export function timeUntil(iso: string): string {
  const delta = new Date(iso).getTime() - Date.now()
  const abs = Math.abs(delta)
  const mins = Math.round(abs / 60000)
  const unit = mins < 60 ? `${mins}m` : abs < 86400000 ? `${Math.round(mins / 60)}h` : `${Math.round(mins / 1440)}d`
  return delta >= 0 ? `in ${unit}` : `${unit} ago`
}
