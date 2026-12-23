import { useState } from 'react'

import { AboutDialog } from '../components/AboutDialog'
import { Icon } from '../components/Icon'
import { Button, Field, Panel, Select, Tag, TextInput } from '../components/ui'
import { CAPTION_PRESETS, PLANS, TIMEZONES, VISUAL_STYLES, VOICES } from '../lib/data'
import { zoneOffsetLabel } from '../lib/format'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'
import type { Channel, PlanId } from '../lib/types'

export function SettingsView() {
  const { state, updatePrefs, resetWorkspace, toast } = useStore()
  const [aboutOpen, setAboutOpen] = useState(false)
  const prefs = state.prefs

  const plan = PLANS[(state.channels[0]?.plan ?? 'starter') as PlanId]
  const connected = state.channels.filter((c) => c.connected)

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="min-w-0">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">Workspace</p>
        <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
          Settings
        </h1>
        <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-3">
          Defaults for new channels, publishing state for this workspace, and an honest account of
          what this build can and cannot do.
        </p>
      </div>

      {/* ------------------------------------------------------ defaults */}
      <Panel
        title="Defaults for new channels"
        className="mt-5"
        action={<Tag icon="plus">Applied on create</Tag>}
      >
        <div className="grid gap-4 px-3.5 py-3.5 sm:grid-cols-2">
          <Field label="AI voice">
            <Select
              value={prefs.voiceId}
              onChange={(e) => updatePrefs({ voiceId: e.target.value })}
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
              value={prefs.captionPresetId}
              onChange={(e) =>
                updatePrefs({ captionPresetId: e.target.value as Channel['captionPresetId'] })
              }
            >
              {CAPTION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Visual style">
            <Select
              value={prefs.styleId}
              onChange={(e) =>
                updatePrefs({ styleId: e.target.value as Channel['styleId'] })
              }
            >
              {VISUAL_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Post time">
            <TextInput
              type="time"
              value={prefs.postTime}
              onChange={(e) => updatePrefs({ postTime: e.target.value })}
            />
          </Field>

          <Field
            label="Audience timezone"
            hint={`Currently ${zoneOffsetLabel(prefs.timezone)}. Posting times are held in this zone.`}
            className="sm:col-span-2"
          >
            <Select
              value={prefs.timezone}
              onChange={(e) => updatePrefs({ timezone: e.target.value })}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.label} — {tz.id}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Panel>

      {/* ----------------------------------------------------- publishing */}
      <Panel title="Publishing" className="mt-4">
        <div className="divide-y divide-line-soft">
          <div className="flex flex-wrap items-start justify-between gap-3 px-3.5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[13.5px] text-ink">YouTube connection</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">
                {connected.length > 0
                  ? `${connected.length} channel${connected.length === 1 ? '' : 's'} marked connected in this workspace.`
                  : 'No channel is connected.'}{' '}
                This build has no OAuth flow and no upload endpoint, so connecting only records
                local state.
              </p>
            </div>
            <Tag icon="youtube" tint={connected.length > 0 ? 'signal' : 'default'}>
              {connected.length > 0 ? 'Demo connected' : 'Not connected'}
            </Tag>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3 px-3.5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[13.5px] text-ink">Auto-publish</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">
                Auto-publish is set per channel, because each channel keeps its own schedule. Open
                a channel to change it.
              </p>
            </div>
            <Button size="sm" onClick={() => navigate('/channels')}>
              Manage channels
            </Button>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3 px-3.5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[13.5px] text-ink">Plan</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">
                {plan.label} · {plan.price} · {state.channels.length} of {plan.channels} channels
                used. {plan.note}
              </p>
            </div>
            <Button size="sm" icon="crown" onClick={() => navigate('/clip-empire')}>
              Clip Empire
            </Button>
          </div>
        </div>
      </Panel>

      {/* -------------------------------------------------------- honesty */}
      <Panel title="What this build does" className="mt-4">
        <div className="px-3.5 py-3.5">
          <div className="flex flex-wrap items-start gap-3 rounded-[var(--radius-sm)] border border-amber/30 bg-amber/8 px-3 py-2.5">
            <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-amber" />
            <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-ink-2">
              No AI model is called, no audio is synthesised, no video is encoded, and nothing is
              uploaded to YouTube. Topics, scripts, voice plans and view counts are all local
              sample data.
            </p>
          </div>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              ['Real', 'Channel setup, daily plan, review and revision flow, timezone conversion, no-repeat topic selection, local persistence'],
              ['Simulated', 'Topic research, script writing, voice recording, rendering, YouTube upload, the background scheduler, analytics'],
            ].map(([label, body]) => (
              <li key={label} className="rounded-[var(--radius-sm)] border border-line bg-panel-2 p-3">
                <p className="font-display text-[12.5px] text-ink">{label}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-3">{body}</p>
              </li>
            ))}
          </ul>

          <Button className="mt-3" icon="info" onClick={() => setAboutOpen(true)}>
            Full breakdown
          </Button>
        </div>
      </Panel>

      {/* ----------------------------------------------------------- data */}
      <Panel title="Workspace data" className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="font-display text-[13.5px] text-ink">Local storage</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">
              {state.shorts.length} Shorts and {state.channels.length} channels are saved in this
              browser. Resetting restores the seeded workspace and clears the saved copy.
            </p>
          </div>
          <Button
            variant="danger"
            icon="trash"
            onClick={() => {
              resetWorkspace()
            }}
          >
            Reset workspace
          </Button>
        </div>
      </Panel>

      <p className="mt-4 text-[12px] text-ink-3">
        Need a different starting point?{' '}
        <button
          type="button"
          onClick={() => toast('info', 'Nothing to install', 'This prototype runs entirely in the browser.')}
          className="underline decoration-line underline-offset-2 transition-colors hover:text-ink"
        >
          This prototype needs no server.
        </button>
      </p>

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}
