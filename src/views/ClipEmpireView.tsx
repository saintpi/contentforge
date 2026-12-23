import { useState } from 'react'

import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { Button, Panel, Tag, TextInput } from '../components/ui'
import { PLANS } from '../lib/data'
import { navigate } from '../lib/router'
import { useStore } from '../lib/useStore'

interface Tool {
  id: string
  name: string
  tagline: string
  body: string
  icon: IconName
}

const TOOLS: Tool[] = [
  {
    id: 'clips',
    name: 'Clips',
    tagline: 'Long video in, clips out',
    body: 'Paste a podcast or interview. The best moments are found, framed 9:16 with captions, and you post the ones you like.',
    icon: 'scissors',
  },
  {
    id: 'watch',
    name: 'Channel Watch',
    tagline: 'Every new upload, clipped',
    body: 'Watch one YouTube channel. Each new long upload is clipped for you, ready to post.',
    icon: 'eye',
  },
  {
    id: 'page',
    name: 'Landing page',
    tagline: 'Your best clips on one page',
    body: 'One public page with your best clips and a button to book you. Link it from your emails.',
    icon: 'grid',
  },
  {
    id: 'prospects',
    name: 'Prospect finder',
    tagline: 'Find people to pitch',
    body: 'Find YouTube creators by niche and audience size, with a public email you can reach.',
    icon: 'target',
  },
  {
    id: 'contacts',
    name: 'Contacts',
    tagline: 'Everyone, in one list',
    body: 'Everyone you can email: creators you found, people you imported, and anyone you added.',
    icon: 'folder',
  },
  {
    id: 'outreach',
    name: 'Outreach',
    tagline: 'Emails that send your clips',
    body: 'Email sequences that send your clips and landing page to the people you want to work with.',
    icon: 'send',
  },
  {
    id: 'inboxes',
    name: 'Inboxes',
    tagline: 'Send from your own mailboxes',
    body: 'The mailboxes your campaigns send from, with their daily limits and health.',
    icon: 'waveform',
  },
  {
    id: 'insights',
    name: 'Insights',
    tagline: 'See what lands',
    body: 'How your emails, clips and landing page are doing.',
    icon: 'trend',
  },
]

export function ClipEmpireView() {
  const { state, toast } = useStore()
  const [url, setUrl] = useState('')
  const [enabled, setEnabled] = useState(false)

  const plan = PLANS[(state.channels[0]?.plan ?? 'starter') as 'starter' | 'pro']

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-amber">Pro module</p>
          <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
            Clip Empire
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-3">
            A separate product from the daily Shorts studio. The studio plans and posts a Short
            every day on its own; Clip Empire turns long videos you already have into clips, and
            then helps you pitch them.
          </p>
        </div>
        <Tag icon="crown" tint="amber">
          {plan.price}
        </Tag>
      </div>

      {/* --------------------------------------------------------- pitch */}
      <Panel className="mt-5" bodyClassName="p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <p className="font-display text-[15px] text-ink">Paste a long podcast or panel</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
              Clip Empire finds the best moments, cuts each into a captioned 9:16 Short, and
              frames it on whoever is talking.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <div className="min-w-[240px] flex-1">
                <TextInput
                  icon="link"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=…"
                />
              </div>
              <Button
                variant="primary"
                icon="scissors"
                onClick={() => {
                  toast(
                    'info',
                    'Nothing was downloaded',
                    'There is no fetcher or transcoder in this build. The form shows the intended flow only.',
                  )
                }}
              >
                Get clips
              </Button>
            </div>
            <p className="mt-2 text-[12px] text-ink-3">
              This form is a demonstration of the intended flow. No video is fetched, downloaded or
              processed.
            </p>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-line bg-panel-2 p-3.5">
            <p className="text-[10.5px] font-display uppercase tracking-[0.15em] text-ink-3">
              In this workspace
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
              {enabled
                ? 'Clip Empire is marked as enabled for this demo. The tools below still have no backend behind them.'
                : 'Clip Empire is not enabled here. It ships with the Pro plan alongside up to 10 channels.'}
            </p>
            <Button
              className="mt-3 w-full"
              size="sm"
              variant={enabled ? 'outline' : 'primary'}
              icon={enabled ? 'check' : 'crown'}
              onClick={() => {
                setEnabled((v) => !v)
                toast(
                  'info',
                  enabled ? 'Clip Empire disabled for this demo' : 'Clip Empire enabled for this demo',
                  'This only flips local state. No feature is switched on server side.',
                )
              }}
            >
              {enabled ? 'Disable module' : 'Enable module (demo)'}
            </Button>
          </div>
        </div>
      </Panel>

      {/* -------------------------------------------------------- tools */}
      <Panel title="Eight tools, one job" className="mt-4">
        <div className="grid gap-px bg-line-soft sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <div key={tool.id} className="bg-panel px-3.5 py-3.5">
              <span
                className={`grid h-8 w-8 place-items-center rounded-[var(--radius-xs)] border ${
                  enabled
                    ? 'border-amber/35 bg-amber/10 text-amber'
                    : 'border-line bg-panel-2 text-ink-3'
                }`}
              >
                <Icon name={tool.icon} size={15} />
              </span>
              <p className="mt-2.5 font-display text-[13px] text-ink">{tool.name}</p>
              <p className="mt-0.5 text-[11.5px] uppercase tracking-[0.08em] text-ink-3">
                {tool.tagline}
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-3">{tool.body}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* --------------------------------------------------------- plans */}
      <Panel title="Plans" className="mt-4">
        <div className="grid gap-px bg-line-soft sm:grid-cols-2">
          {(['starter', 'pro'] as const).map((id) => {
            const p = PLANS[id]
            const current = (state.channels[0]?.plan ?? 'starter') === id
            return (
              <div key={id} className="bg-panel px-3.5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-[14px] text-ink">{p.label}</p>
                  {current ? <Tag tint="signal">This workspace</Tag> : null}
                </div>
                <p className="mt-1 font-display text-[19px] font-semibold tracking-tight text-ink">
                  {p.price}
                </p>
                <ul className="mt-2 space-y-1 text-[12.5px] text-ink-3">
                  <li>· {p.note}</li>
                  <li>· {id === 'pro' ? 'Clip Empire: all eight tools' : 'Daily Shorts studio only'}</li>
                  <li>· Up to {p.channels} channel{p.channels === 1 ? '' : 's'}</li>
                </ul>
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => navigate('/')}>Back to the studio</Button>
        <span className="text-[12px] text-ink-3">
          The daily studio and Clip Empire are separate modules — the studio never calls into this
          one.
        </span>
      </div>
    </div>
  )
}
