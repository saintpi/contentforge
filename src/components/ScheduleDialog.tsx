import { useEffect, useMemo, useState } from 'react'

import { Modal } from './Modal'
import { Button, Field, Select, TextInput } from './ui'
import { TIMEZONES } from '../lib/data'
import { fmtClockInZone, fmtDay, isoDate, zoneOffsetLabel, zonedTimeToUtc } from '../lib/format'
import { useStore } from '../lib/useStore'
import type { Channel, Short } from '../lib/types'

/**
 * Schedules a Short into a slot.
 *
 * The slot is stored against the audience's timezone and converted to a real
 * instant, so the time shown next to it is genuinely correct. Nothing is sent
 * anywhere — there is no uploader in this build.
 */
export function ScheduleDialog({
  open,
  onClose,
  short,
  channel,
}: {
  open: boolean
  onClose: () => void
  short: Short
  channel: Channel
}) {
  const { scheduleShort } = useStore()
  const [date, setDate] = useState(short.date)
  const [time, setTime] = useState(channel.postTime)
  const [timezone, setTimezone] = useState(channel.timezone)

  useEffect(() => {
    if (!open) return
    setDate(short.date)
    setTime(channel.postTime)
    setTimezone(channel.timezone)
  }, [open, short.date, channel.postTime, channel.timezone])

  const instant = useMemo(() => {
    try {
      return zonedTimeToUtc(date, time, timezone)
    } catch {
      return null
    }
  }, [date, time, timezone])

  const iso = instant && !Number.isNaN(instant.getTime()) ? instant.toISOString() : null

  const confirm = () => {
    if (!iso) return
    scheduleShort(short.id, iso)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule this Short"
      description={`${short.title} — slot is held in the audience's timezone.`}
      width={520}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="calendar" onClick={confirm} disabled={!iso}>
            Hold this slot
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Time">
            <TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>

        <Field
          label="Audience timezone"
          hint={`Currently ${zoneOffsetLabel(timezone)}. The channel posts at ${channel.postTime} in this zone.`}
        >
          <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((tz) => (
              <option key={tz.id} value={tz.id}>
                {tz.label} — {tz.id}
              </option>
            ))}
          </Select>
        </Field>

        {iso ? (
          <div className="rounded-[var(--radius-sm)] border border-line bg-panel-2 p-3">
            <p className="text-[11px] font-display uppercase tracking-[0.13em] text-ink-3">
              Slot in the audience's timezone
            </p>
            <p className="mt-1.5 font-display text-[15px] text-ink">
              {fmtClockInZone(iso, timezone)}{' '}
              <span className="text-ink-3">
                · {fmtDay(new Date(iso))} · {timezone}
              </span>
            </p>
            <p className="mt-1 text-[12px] text-ink-3">
              That is {fmtClockInZone(iso, Intl.DateTimeFormat().resolvedOptions().timeZone)} in your
              own timezone.
            </p>
          </div>
        ) : (
          <p className="text-[12.5px] text-ember">That combination is not a valid date and time.</p>
        )}

        <p className="text-[12px] leading-relaxed text-ink-3">
          This build has no YouTube connection and no uploader. The slot is saved in this browser
          only, and the Short stays marked as not published.
        </p>
      </div>
    </Modal>
  )
}

/** The next slot this channel would post at, used on the review panel. */
export function nextSlotFor(channel: Channel): string {
  const today = isoDate(new Date())
  let candidate = zonedTimeToUtc(today, channel.postTime, channel.timezone)
  if (candidate.getTime() <= Date.now()) {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    candidate = zonedTimeToUtc(isoDate(tomorrow), channel.postTime, channel.timezone)
  }
  return candidate.toISOString()
}
