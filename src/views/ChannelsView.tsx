import { useState } from 'react'

import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { StatusPill } from '../components/StatusPill'
import { Button, Field, OptionCard, Panel, Select, Tag, TextInput, Textarea, Toggle } from '../components/ui'
import { CAPTION_PRESETS, NICHES, PLANS, TIMEZONES, VISUAL_STYLES, VOICES } from '../lib/data'
import { useStore } from '../lib/useStore'
import type { Channel, NicheId, PlanId } from '../lib/types'

const uid = () => Math.random().toString(36).slice(2, 9)

export function ChannelsView() {
  const { state, addChannel, updateChannel, removeChannel, setActiveChannel, setAutoPublish } =
    useStore()
  const [adding, setAdding] = useState(false)

  const plan = PLANS[(state.channels[0]?.plan ?? 'starter') as PlanId]
  const used = state.channels.length

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">Workspace</p>
          <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
            Channels
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-3">
            Each channel runs its own daily plan with its own niche, audience, voice, visual style,
            caption preset and posting time.
          </p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
          Add channel
        </Button>
      </div>

      <Panel className="mt-5" bodyClassName="px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-xs)] border border-amber/35 bg-amber/10 text-amber">
              <Icon name="crown" size={15} />
            </span>
            <div>
              <p className="font-display text-[13.5px] text-ink">
                {plan.label} plan · {used} of {plan.channels} channels
              </p>
              <p className="text-[12px] text-ink-3">
                {plan.price} · {plan.note}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {Array.from({ length: plan.channels }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-6 rounded-full ${i < used ? 'bg-signal' : 'bg-line'}`}
                />
              ))}
            </div>
            <Tag tint={used >= plan.channels ? 'amber' : 'default'}>
              {used >= plan.channels ? 'Limit reached' : `${plan.channels - used} left`}
            </Tag>
          </div>
        </div>
      </Panel>

      <div className="mt-4 space-y-4">
        {state.channels.map((c) => {
          const isActive = c.id === state.activeChannelId
          const shorts = state.shorts.filter((s) => s.channelId === c.id)
          const pending = shorts.filter((s) => s.status === 'in_review' || s.status === 'revision')
          const posted = shorts.filter((s) => s.status === 'published')

          return (
            <Panel
              key={c.id}
              className={isActive ? 'border-signal/35' : ''}
              title={c.name}
              action={
                <div className="flex shrink-0 items-center gap-2">
                  {isActive ? <Tag icon="check" tint="signal">Active</Tag> : null}
                  <Tag tint={c.plan === 'pro' ? 'amber' : 'default'}>{c.plan}</Tag>
                </div>
              }
            >
              <div className="px-3.5 py-3.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10.5px] text-ink-3">
                  <span>{c.handle}</span>
                  <span className="text-line">·</span>
                  <span>
                    {posted.length} posted · {pending.length} waiting
                  </span>
                  <span className="text-line">·</span>
                  <span>
                    posts {c.postTime} {c.timezone}
                  </span>
                </div>

                <div className="mt-3.5 grid gap-4 lg:grid-cols-2">
                  <div className="space-y-3.5">
                    <Field label="Channel name">
                      <TextInput
                        value={c.name}
                        onChange={(e) => updateChannel(c.id, { name: e.target.value })}
                      />
                    </Field>

                    <Field
                      label="Niche"
                      hint="Type the topic your channel is about. Every Short is planned from it."
                    >
                      <TextInput
                        value={c.niche}
                        onChange={(e) => {
                          const niche = e.target.value
                          const match = NICHES.find((n) => n.name.toLowerCase() === niche.toLowerCase())
                          updateChannel(c.id, {
                            niche,
                            nicheId: (match?.id ?? 'other') as NicheId,
                          })
                        }}
                      />
                    </Field>

                    <Field label="Audience" hint="Who is watching, in one line.">
                      <Textarea
                        rows={2}
                        value={c.audience}
                        onChange={(e) => updateChannel(c.id, { audience: e.target.value })}
                      />
                    </Field>
                  </div>

                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="AI voice">
                        <Select
                          value={c.voiceId}
                          onChange={(e) => updateChannel(c.id, { voiceId: e.target.value })}
                        >
                          {VOICES.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} · {v.accent}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Caption preset">
                        <Select
                          value={c.captionPresetId}
                          onChange={(e) =>
                            updateChannel(c.id, { captionPresetId: e.target.value as Channel['captionPresetId'] })
                          }
                        >
                          {CAPTION_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>

                    <Field label="Visual style">
                      <Select
                        value={c.styleId}
                        onChange={(e) =>
                          updateChannel(c.id, { styleId: e.target.value as Channel['styleId'] })
                        }
                      >
                        {VISUAL_STYLES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Post time">
                        <TextInput
                          type="time"
                          value={c.postTime}
                          onChange={(e) => updateChannel(c.id, { postTime: e.target.value })}
                        />
                      </Field>
                      <Field label="Audience timezone">
                        <Select
                          value={c.timezone}
                          onChange={(e) => updateChannel(c.id, { timezone: e.target.value })}
                        >
                          {TIMEZONES.map((tz) => (
                            <option key={tz.id} value={tz.id}>
                              {tz.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                  </div>
                </div>

                {/* ------------------------------------------------- publishing */}
                <div className="mt-4 border-t border-line-soft pt-3.5">
                  <p className="mb-2.5 text-[10.5px] font-display uppercase tracking-[0.15em] text-ink-3">
                    Publishing
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <OptionCard
                      selected={!c.autoPublish}
                      onSelect={() => setAutoPublish(c.id, false)}
                      icon="checklist"
                      title="Review before publishing"
                      body="Every Short waits for your OK before it is scheduled."
                    />
                    <OptionCard
                      selected={c.autoPublish}
                      onSelect={() => setAutoPublish(c.id, true)}
                      icon="bolt"
                      title="Auto-publish"
                      body="Approved Shorts take the next slot on their own."
                    />
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-sm)] border border-line bg-panel-2 px-3 py-2.5">
                      <Toggle
                        checked={c.connected}
                        onChange={(next) => updateChannel(c.id, { connected: next })}
                        label="YouTube channel connected"
                        description={
                          c.connected
                            ? 'Marked connected in this workspace. No OAuth flow exists here.'
                            : 'Demo toggle only — there is no OAuth flow and no uploader.'
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-line bg-panel-2 px-3 py-2.5">
                      <span className="min-w-0">
                        <span className="block text-[13px] font-display text-ink">
                          Waiting for review
                        </span>
                        <span className="mt-0.5 block text-[12px] leading-snug text-ink-3">
                          {pending.length} Short{pending.length === 1 ? '' : 's'} need a decision.
                        </span>
                      </span>
                      {pending[0] ? <StatusPill status={pending[0].status} /> : null}
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  {!isActive ? (
                    <Button size="sm" icon="check" onClick={() => setActiveChannel(c.id)}>
                      Make active
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="danger"
                    icon="trash"
                    onClick={() => {
                      removeChannel(c.id)
                    }}
                  >
                    Delete channel
                  </Button>
                  <span className="text-[11.5px] text-ink-3">
                    Deleting removes this channel and its Shorts from the local workspace.
                  </span>
                </div>
              </div>
            </Panel>
          )
        })}
      </div>

      <AddChannelModal open={adding} onClose={() => setAdding(false)} onCreate={addChannel} />
    </div>
  )
}

function AddChannelModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (channel: Channel) => string
}) {
  const { state } = useStore()
  const prefs = state.prefs
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [nicheId, setNicheId] = useState<NicheId>('finance')
  const [niche, setNiche] = useState('Personal Finance')
  const [audience, setAudience] = useState('')
  const [voiceId, setVoiceId] = useState(prefs.voiceId)
  const [styleId, setStyleId] = useState<Channel['styleId']>(prefs.styleId)
  const [captionPresetId, setCaptionPresetId] = useState<Channel['captionPresetId']>(
    prefs.captionPresetId,
  )
  const [timezone, setTimezone] = useState(prefs.timezone)
  const [postTime, setPostTime] = useState(prefs.postTime)

  const plan: PlanId = state.channels.some((c) => c.plan === 'pro') ? 'pro' : 'starter'
  const limit = PLANS[plan].channels
  const atLimit = state.channels.length >= limit

  const submit = () => {
    if (!name.trim()) return
    const channel: Channel = {
      id: `ch-${uid()}`,
      name: name.trim(),
      handle: handle.trim() || `@${name.trim().toLowerCase().replace(/\s+/g, '')}`,
      niche: niche.trim() || NICHES.find((n) => n.id === nicheId)?.name || 'Your niche',
      nicheId,
      audience: audience.trim() || 'Curious people who want the useful half of this topic.',
      voiceId,
      styleId,
      captionPresetId,
      timezone,
      postTime,
      reviewRequired: true,
      autoPublish: false,
      connected: false,
      plan,
      createdAt: new Date().toISOString(),
    }
    onCreate(channel)
    setName('')
    setHandle('')
    setAudience('')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Set up a channel"
      description="This is the one-time setup. Everything after it runs on its own."
      width={620}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" onClick={submit} disabled={atLimit || !name.trim()}>
            Create channel
          </Button>
        </>
      }
    >
      {atLimit ? (
        <p className="mb-4 rounded-[var(--radius-sm)] border border-amber/35 bg-amber/10 px-3 py-2 text-[12.5px] text-ink-2">
          The {PLANS[plan].label} plan holds {limit} channel{limit === 1 ? '' : 's'}. Delete one first
          to add another.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Channel name">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Daily Personal Finance"
          />
        </Field>
        <Field label="Handle">
          <TextInput
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="@dailyfinance"
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Niche preset">
          <Select
            value={nicheId}
            onChange={(e) => {
              const id = e.target.value as NicheId
              setNicheId(id)
              setNiche(NICHES.find((n) => n.id === id)?.name ?? '')
            }}
          >
            {NICHES.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Your topic" hint="You can write any niche — this only sets the starting point.">
          <TextInput value={niche} onChange={(e) => setNiche(e.target.value)} />
        </Field>
      </div>

      <Field label="Who watches" className="mt-4">
        <Textarea
          rows={2}
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          placeholder="Curious people who like the story behind everyday prices."
        />
      </Field>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="AI voice">
          <Select value={voiceId} onChange={(e) => setVoiceId(e.target.value)}>
            {VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} · {v.accent}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Visual style">
          <Select
            value={styleId}
            onChange={(e) => setStyleId(e.target.value as Channel['styleId'])}
          >
            {VISUAL_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field label="Caption preset">
          <Select
            value={captionPresetId}
            onChange={(e) => setCaptionPresetId(e.target.value as Channel['captionPresetId'])}
          >
            {CAPTION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Post time">
          <TextInput type="time" value={postTime} onChange={(e) => setPostTime(e.target.value)} />
        </Field>
        <Field label="Audience timezone">
          <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((tz) => (
              <option key={tz.id} value={tz.id}>
                {tz.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  )
}
