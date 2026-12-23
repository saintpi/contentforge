import { useMemo, useState } from 'react'

import { Icon } from '../components/Icon'
import { PerformanceSummary } from '../components/PerformanceSummary'
import { ScheduleDialog } from '../components/ScheduleDialog'
import { ShortPreview } from '../components/ShortPreview'
import { StageRail } from '../components/StageRail'
import { StatusPill } from '../components/StatusPill'
import { Button, EmptyState, Panel, Tag, Textarea } from '../components/ui'
import { findPreset, findStyle, findVoice } from '../lib/data'
import { fmtClockInZone, fmtDay, fmtDuration, fmtLongDate, isoDate, parseIsoDate } from '../lib/format'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'
import type { Channel, Short } from '../lib/types'

export function TodayView() {
  const { state, generateShort, approveShort, requestRevision, regenerateShort, updateShort, toast } =
    useStore()

  const channel = state.channels.find((c) => c.id === state.activeChannelId) ?? state.channels[0]
  const today = isoDate(new Date())

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const [editingLine, setEditingLine] = useState<string | null>(null)

  const channelShorts = useMemo(
    () => state.shorts.filter((s) => s.channelId === channel?.id),
    [state.shorts, channel?.id],
  )

  if (!channel) {
    return (
      <EmptyState
        icon="tv"
        title="No channel yet"
        body="Create a channel to start the daily plan. Each channel keeps its own niche, voice, style and schedule."
        action={
          <Button variant="primary" icon="plus" onClick={() => navigate('/channels')}>
            Set up a channel
          </Button>
        }
      />
    )
  }

  const short = channelShorts.find((s) => s.date === today)
  const style = findStyle(channel.styleId)
  const voice = findVoice(channel.voiceId)
  const preset = findPreset(channel.captionPresetId)

  const upcoming = channelShorts
    .filter((s) => s.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  const startGeneration = () => {
    generateShort(channel.id, today)
    toast('info', "Today's Short generated", 'Topic, script, visuals and voice plan were built locally.')
  }

  const saveLine = (lineId: string, text: string) => {
    if (!short) return
    updateShort(short.id, {
      script: short.script.map((l) => (l.id === lineId ? { ...l, text } : l)),
    })
  }

  const reviewCopy = (s: Short) => {
    if (s.status === 'in_review')
      return channel.autoPublish
        ? 'Auto-publish is on. Approving will hold the next slot without asking again.'
        : 'This Short waits for your OK before it can be scheduled.'
    if (s.status === 'revision') return 'Sent back for revision. Rework it, then send it back for review.'
    if (s.status === 'approved') return 'Approved and waiting for a slot.'
    if (s.status === 'scheduled') return 'Slot held. Nothing is uploaded — this build has no uploader.'
    return 'Marked as posted in this workspace. No video was uploaded.'
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-7">
      {/* ------------------------------------------------------------ head */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">
            {fmtLongDate(new Date())}
          </p>
          <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
            Today&rsquo;s Short
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-3">
            <span>{channel.name}</span>
            <span className="text-line">·</span>
            <span>{style.name}</span>
            <span className="text-line">·</span>
            <span>
              {voice.name}, {voice.accent}
            </span>
            <span className="text-line">·</span>
            <span>
              posts {channel.postTime} {channel.timezone}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {short ? <StatusPill status={short.status} /> : null}
          {short ? (
            <>
              <Button icon="refresh" onClick={() => regenerateShort(short.id)}>
                New topic
              </Button>
              <Button icon="eye" onClick={() => navigate(`/s/${short.id}`)}>
                Open review
              </Button>
              {short.status === 'in_review' || short.status === 'revision' ? (
                <Button variant="primary" icon="check" onClick={() => approveShort(short.id)}>
                  Approve
                </Button>
              ) : null}
            </>
          ) : (
            <Button variant="primary" icon="sparkle" onClick={startGeneration}>
              Generate today&rsquo;s Short
            </Button>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------- no short */}
      {!short ? (
        <Panel className="mt-5">
          <EmptyState
            icon="sparkle"
            title="Nothing planned for today yet"
            body={`The daily job for ${channel.name} has not run. Generate it to get a topic, script, visual plan and voiceover plan for today.`}
            action={
              <Button variant="primary" icon="sparkle" onClick={startGeneration}>
                Generate today&rsquo;s Short
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_356px] xl:grid-cols-[minmax(0,1fr)_384px]">
          {/* -------------------------------------------- 1 · the Short */}
          <Panel className="lg:col-start-1 lg:row-start-1" bodyClassName="p-3.5 sm:p-4">
            <div className="grid gap-4 sm:grid-cols-[206px_minmax(0,1fr)]">
              <ShortPreview short={short} />

              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-[17px] font-semibold leading-tight tracking-tight text-ink">
                      {short.title}
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{short.hook}</p>
                  </div>
                  <Tag icon="film">{fmtDuration(short.durationSec)}</Tag>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Tag icon="type">{style.name}</Tag>
                  <Tag icon="captions">{preset.name} captions</Tag>
                  <Tag icon="mic">{voice.name}</Tag>
                  {short.topicReused ? (
                    <Tag icon="alert" tint="amber">
                      Topic pool exhausted
                    </Tag>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-line-soft pt-3.5">
              <p className="mb-2.5 text-[10.5px] font-display uppercase tracking-[0.15em] text-ink-3">
                Today&rsquo;s pipeline
              </p>
              <StageRail stage={short.stage} />
            </div>
          </Panel>

          {/* ------------------------------------------ 2 · review state */}
          <div className="space-y-4 lg:col-start-2 lg:row-start-1">
            <Panel title="Review">
            <div className="px-3.5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <StatusPill status={short.status} />
                {short.notes ? (
                  <span className="shrink-0 font-mono text-[10.5px] text-ember">note attached</span>
                ) : null}
              </div>

              <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-3">{reviewCopy(short)}</p>

              {short.notes ? (
                <p className="mt-2.5 rounded-[var(--radius-sm)] border border-ember/30 bg-ember/8 px-2.5 py-2 text-[12px] leading-relaxed text-ink-2">
                  {short.notes}
                </p>
              ) : null}

              {short.scheduledFor ? (
                <div className="mt-3 rounded-[var(--radius-sm)] border border-sky/30 bg-sky/8 px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-display uppercase tracking-[0.12em] text-sky">
                    <Icon name="calendar" size={12} />
                    Slot held
                  </p>
                  <p className="mt-1 font-display text-[13px] text-ink">
                    {fmtDay(new Date(short.scheduledFor))} ·{' '}
                    {fmtClockInZone(short.scheduledFor, channel.timezone)}{' '}
                    <span className="text-ink-3">({channel.timezone})</span>
                  </p>
                </div>
              ) : null}

              <ReviewActions
                short={short}
                channel={channel}
                note={note}
                noteOpen={noteOpen}
                onNote={setNote}
                onToggleNote={() => {
                  setNoteOpen((v) => !v)
                  setNote(short.notes)
                }}
                onSchedule={() => setScheduleOpen(true)}
                onSendBack={() => {
                  requestRevision(short.id, note.trim())
                  setNoteOpen(false)
                }}
              />
              </div>
            </Panel>

            <Panel
              title="Upcoming"
              action={
                <button
                  type="button"
                  onClick={() => navigate('/queue')}
                  className="shrink-0 text-[11.5px] font-display text-ink-3 transition-colors hover:text-signal"
                >
                  All
                </button>
              }
            >
              {upcoming.length === 0 ? (
                <p className="px-3.5 py-4 text-[12.5px] text-ink-3">
                  No further Shorts are planned for this channel yet.
                </p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {upcoming.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/s/${s.id}`)}
                        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-panel-2"
                      >
                        <span className="w-11 shrink-0 font-mono text-[10.5px] text-ink-3">
                          {fmtDay(parseIsoDate(s.date))}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">
                          {s.title}
                        </span>
                        <StatusPill status={s.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* ----------------------------------------------- 3 · the script */}
          <Panel
            className="lg:col-start-1 lg:row-start-2"
            title="Script and visuals"
            action={
              <span className="shrink-0 font-mono text-[10.5px] text-ink-3">
                {short.script.length} lines
              </span>
            }
          >
            <ul className="divide-y divide-line-soft">
              {short.script.map((line, i) => {
                const isEditing = editingLine === line.id
                return (
                  <li key={line.id} className="px-3.5 py-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 shrink-0 font-mono text-[10.5px] tabular-nums text-ink-3">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div>
                            <Textarea
                              rows={2}
                              defaultValue={line.text}
                              autoFocus
                              onChange={(e) => saveLine(line.id, e.target.value)}
                            />
                            <div className="mt-2 flex items-center gap-2">
                              <Button size="sm" variant="primary" onClick={() => setEditingLine(null)}>
                                Save line
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditingLine(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[13.5px] leading-relaxed text-ink">{line.text}</p>
                        )}
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-3">
                          <span className="font-mono tabular-nums">
                            {line.startSec.toFixed(1)}s → {line.endSec.toFixed(1)}s
                          </span>
                          <span className="text-line">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Icon name="frame" size={11} />
                            {line.visual}
                          </span>
                        </p>
                      </div>
                      {isEditing ? null : (
                        <button
                          type="button"
                          onClick={() => setEditingLine(line.id)}
                          aria-label={`Edit line ${i + 1}`}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[var(--radius-xs)] text-ink-3 transition-colors hover:bg-panel-3 hover:text-ink"
                        >
                          <Icon name="pencil" size={13} />
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>

          {/* ------------------------------- 4 · performance summary */}
          <div className="lg:col-start-2 lg:row-start-2">
            <PerformanceSummary shorts={channelShorts} />
          </div>
        </div>
      )}

      {short ? (
        <ScheduleDialog
          open={scheduleOpen}
          onClose={() => setScheduleOpen(false)}
          short={short}
          channel={channel}
        />
      ) : null}
    </div>
  )
}

function ReviewActions({
  short,
  channel,
  note,
  noteOpen,
  onNote,
  onToggleNote,
  onSchedule,
  onSendBack,
}: {
  short: Short
  channel: Channel
  note: string
  noteOpen: boolean
  onNote: (value: string) => void
  onToggleNote: () => void
  onSchedule: () => void
  onSendBack: () => void
}) {
  const { approveShort } = useStore()

  return (
    <>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon="check"
          onClick={() => approveShort(short.id)}
          disabled={short.status === 'published'}
        >
          Approve
        </Button>
        <Button icon="calendar" onClick={onSchedule}>
          Schedule
        </Button>
        <Button icon="pencil" onClick={onToggleNote}>
          Revise
        </Button>
      </div>

      {noteOpen ? (
        <div className="mt-3">
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => onNote(e.target.value)}
            placeholder="What needs to change? e.g. the hook lands too late"
          />
          <div className="mt-2 flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={onSendBack}>
              Send back
            </Button>
            <Button size="sm" variant="ghost" onClick={onToggleNote}>
              Cancel
            </Button>
          </div>
          <p className="mt-2 text-[11.5px] text-ink-3">
            The Short stays in {channel.name}&rsquo;s queue until you rework it.
          </p>
        </div>
      ) : null}
    </>
  )
}
