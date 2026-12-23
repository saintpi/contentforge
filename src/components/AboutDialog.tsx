import { Modal } from './Modal'
import { Icon } from './Icon'
import { Tag } from './ui'

const REAL: { title: string; body: string }[] = [
  {
    title: 'Channel configuration',
    body: 'Niche, audience, AI voice, visual style, caption preset, posting time and audience timezone are stored per channel and drive every plan.',
  },
  {
    title: 'The daily plan',
    body: 'Each day produces a topic, script, visual plan, voiceover plan and a finished Short record, tracked through the same six stages the pipeline uses.',
  },
  {
    title: 'No repeats',
    body: 'Topic selection checks every topic the channel has already used before picking the next one, and says so when the pool runs dry.',
  },
  {
    title: 'Review, revise, schedule',
    body: 'Approve, send back for revision with a note, or hold a slot. Timezone conversion is real — the slot you see is the instant it would go out.',
  },
  {
    title: 'Persistence',
    body: 'Your workspace is saved in this browser via localStorage and restored on reload.',
  },
]

const SIMULATED: { title: string; body: string }[] = [
  {
    title: 'AI research and writing',
    body: 'Topics and scripts come from a local template bank written for this prototype. No model is called.',
  },
  {
    title: 'AI voiceover',
    body: 'The voice choice is recorded, but no audio is synthesised and no audio file is produced.',
  },
  {
    title: 'Rendering',
    body: 'The preview draws a 9:16 frame with word-by-word caption timing. No video file is encoded.',
  },
  {
    title: 'YouTube connection',
    body: 'There is no OAuth flow and no upload endpoint. Connecting a channel only flips local state.',
  },
  {
    title: 'Publishing and the scheduler',
    body: 'Approving and scheduling change local state only. Nothing is posted, and no background job runs on a clock.',
  },
  {
    title: 'View counts',
    body: 'Performance figures are seeded sample numbers, not real analytics from YouTube.',
  },
]

export function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="What this build actually does"
      description="A local prototype of a faceless Shorts automation studio. It is honest about the line between real behaviour and simulated behaviour."
      width={680}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <section>
          <Tag icon="check" tint="signal">
            Real in this build
          </Tag>
          <ul className="mt-3 space-y-3">
            {REAL.map((item) => (
              <li key={item.title}>
                <p className="font-display text-[13px] text-ink">{item.title}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <Tag icon="info" tint="amber">
            Simulated here
          </Tag>
          <ul className="mt-3 space-y-3">
            {SIMULATED.map((item) => (
              <li key={item.title}>
                <p className="font-display text-[13px] text-ink">{item.title}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-amber/30 bg-amber/8 px-3 py-2.5">
        <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-amber" />
        <p className="text-[12.5px] leading-relaxed text-ink-2">
          Nothing in this build can publish anything. A Short marked “Posted” was marked posted by
          this workspace, and no file left your browser.
        </p>
      </div>
    </Modal>
  )
}
