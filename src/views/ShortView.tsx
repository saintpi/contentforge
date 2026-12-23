import { useMemo, useState } from 'react'

import { Icon } from '../components/Icon'
import { ScheduleDialog } from '../components/ScheduleDialog'
import { ShortPreview } from '../components/ShortPreview'
import { StageRail } from '../components/StageRail'
import { StatusPill } from '../components/StatusPill'
import { Button, EmptyState, Field, Panel, Tag, TextInput, Textarea } from '../components/ui'
import { CAPTION_PRESETS, findPreset, findStyle, findVoice } from '../lib/data'
import { fmtClockInZone, fmtDay, fmtDuration, parseIsoDate } from '../lib/format'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'
import type { CaptionPresetId } from '../lib/types'

type Tab = 'script' | 'captions' | 'metadata'

export function ShortView({ shortId }: { shortId: string }) {
  const { state, approveShort, requestRevision, regenerateShort, updateShort, markPublished } =
    useStore()
  const [tab, setTab] = useState<Tab>('script')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)

  const short = state.shorts.find((s) => s.id === shortId)
  const channel = state.channels.find((c) => c.id === short?.channelId)

  const style = short ? findStyle(short.styleId) : null
  const voice = short ? findVoice(short.voiceId) : null
  const preset = short ? findPreset(short.captionPresetId) : null

  const wordCount = useMemo(
    () => (short ? short.script.join(' ').split(/\s+/).filter(Boolean).length : 0),
    [short],
  )

  if (!short || !channel || !style || !voice || !preset) {
    return (
      <EmptyState
        icon="film"
        title="That Short is not here"
        body="It may have been deleted, or it belongs to a channel that no longer exists."
        action={
          <Button variant="primary" onClick={() => navigate('/queue')}>
            Back to the queue
          </Button>
        }
      />
    )
  }

  const tabs: { id: Tab; label: string; icon: 'type' | 'captions' | 'folder' }[] = [
    { id: 'script', label: 'Script', icon: 'type' },
    { id: 'captions', label: 'Captions', icon: 'captions' },
    { id: 'metadata', label: 'Metadata', icon: 'folder' },
  ]

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 lg:px-7">
      <button
        type="button"
        onClick={() => navigate('/queue')}
        className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] font-display text-ink-3 transition-colors hover:text-ink"
      >
        <Icon name="arrowLeft" size={14} />
        Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">
            {channel.name} · {fmtDay(parseIsoDate(short.date))}
          </p>
          <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[25px]">
            {short.title}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-3">
            <StatusPill status={short.status} />
            <span className="text-line">·</span>
            <span>{fmtDuration(short.durationSec)}</span>
            <span className="text-line">·</span>
            <span>{wordCount} words</span>
            <span className="text-line">·</span>
            <span>{style.name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button icon="refresh" onClick={() => regenerateShort(short.id)}>
            New topic
          </Button>
          <Button icon="pencil" onClick={() => setNoteOpen((v) => !v)}>
            Revise
          </Button>
          <Button icon="calendar" onClick={() => setScheduleOpen(true)}>
            Schedule
          </Button>
          <Button variant="primary" icon="check" onClick={() => approveShort(short.id)}>
            Approve
          </Button>
        </div>
      </div>

      {short.notes || noteOpen ? (
        <div className="mt-3 rounded-[var(--radius-sm)] border border-ember/30 bg-ember/8 px-3 py-2.5">
          {noteOpen ? (
            <>
              <Textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What needs to change?"
              />
              <div className="mt-2 flex items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    requestRevision(short.id, note.trim())
                    setNoteOpen(false)
                  }}
                >
                  Send back
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setNoteOpen(false)}>
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <p className="text-[12.5px] leading-relaxed text-ink-2">{short.notes}</p>
          )}
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* ------------------------------------------------------- preview */}
        <div className="space-y-4">
          <ShortPreview short={short} />

          <Panel title="Pipeline">
            <div className="px-3.5 py-3.5">
              <StageRail stage={short.stage} className="flex-col" />
            </div>
          </Panel>

          <Panel title="Plan">
            <dl className="divide-y divide-line-soft text-[12.5px]">
              {[
                ['Topic', short.topic],
                ['Voice', `${voice.name} · ${voice.accent}`],
                ['Style', style.name],
                ['Captions', preset.name],
                ['Channel', channel.name],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3 px-3.5 py-2">
                  <dt className="shrink-0 text-ink-3">{k}</dt>
                  <dd className="min-w-0 text-right text-ink">{v}</dd>
                </div>
              ))}
              {short.scheduledFor ? (
                <div className="flex items-start justify-between gap-3 px-3.5 py-2">
                  <dt className="shrink-0 text-ink-3">Slot</dt>
                  <dd className="min-w-0 text-right text-sky">
                    {fmtDay(new Date(short.scheduledFor))} ·{' '}
                    {fmtClockInZone(short.scheduledFor, channel.timezone)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Panel>

          {short.status === 'scheduled' ? (
            <Button className="w-full" icon="youtube" onClick={() => markPublished(short.id)}>
              Simulate post
            </Button>
          ) : null}
        </div>

        {/* ---------------------------------------------------------- tabs */}
        <div>
          <div className="flex items-center gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-pressed={tab === t.id}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] border px-2.5 text-[12px] font-display transition-colors ${
                  tab === t.id
                    ? 'border-signal/45 bg-signal/12 text-signal'
                    : 'border-line bg-panel-2 text-ink-2 hover:border-ink-3 hover:text-ink'
                }`}
              >
                <Icon name={t.icon} size={13} />
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            {tab === 'script' ? (
              <Panel title="Script">
                <ul className="divide-y divide-line-soft">
                  {short.script.map((line, i) => (
                    <li key={line.id} className="px-3.5 py-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0 font-mono text-[10.5px] tabular-nums text-ink-3">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Textarea
                            rows={2}
                            value={line.text}
                            onChange={(e) =>
                              updateShort(short.id, {
                                script: short.script.map((l) =>
                                  l.id === line.id ? { ...l, text: e.target.value } : l,
                                ),
                              })
                            }
                          />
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
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            {tab === 'captions' ? (
              <>
                <Panel title="Caption preset">
                  <div className="px-3.5 py-3.5">
                    <p className="text-[12.5px] leading-relaxed text-ink-3">
                      Captions are timed word by word, so the highlight lands on the beat rather than
                      sliding through the whole line. Pick the preset this Short should use.
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {CAPTION_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            updateShort(short.id, { captionPresetId: p.id as CaptionPresetId })
                          }
                          aria-pressed={short.captionPresetId === p.id}
                          className={`rounded-[var(--radius-sm)] border px-3 py-2.5 text-left transition-colors ${
                            short.captionPresetId === p.id
                              ? 'border-signal/45 bg-signal/8'
                              : 'border-line bg-panel-2 hover:border-ink-3'
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-display text-[13px] text-ink">{p.name}</span>
                            {short.captionPresetId === p.id ? (
                              <Icon name="check" size={13} className="text-signal" />
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-[12px] text-ink-3">{p.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </Panel>

                <div className="mt-3 grid gap-3 sm:grid-cols-4">
                  {CAPTION_PRESETS.map((p) => (
                    <div key={p.id} className="min-w-0">
                      <ShortPreview
                        short={{ ...short, captionPresetId: p.id }}
                        compact
                        className="w-full"
                      />
                      <p className="mt-1.5 text-center font-display text-[11.5px] text-ink-2">
                        {p.name}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}

            {tab === 'metadata' ? (
              <Panel title="YouTube metadata">
                <div className="space-y-4 px-3.5 py-3.5">
                  <Field label="Title" hint="Written for the search and the tap, not the algorithm.">
                    <TextInput
                      value={short.title}
                      onChange={(e) => updateShort(short.id, { title: e.target.value })}
                    />
                  </Field>

                  <Field label="Description">
                    <Textarea
                      rows={8}
                      value={short.description}
                      onChange={(e) => updateShort(short.id, { description: e.target.value })}
                    />
                  </Field>

                  <Field label="Tags" hint="Comma separated. These are written, never published.">
                    <TextInput
                      value={short.tags.join(', ')}
                      onChange={(e) =>
                        updateShort(short.id, {
                          tags: e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </Field>

                  <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3.5">
                    {short.tags.map((t) => (
                      <Tag key={t}>#{t}</Tag>
                    ))}
                    <span className="text-[12px] text-ink-3">
                      <Icon name="info" size={11} className="mr-1 inline" />
                      Nothing here is sent to YouTube.
                    </span>
                  </div>
                </div>
              </Panel>
            ) : null}
          </div>
        </div>
      </div>

      <ScheduleDialog
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        short={short}
        channel={channel}
      />
    </div>
  )
}
