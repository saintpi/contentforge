import type { Channel, NicheId, ScriptLine, Short, TopicSeed, VisualStyleId } from './types'
import { TOPIC_BANK } from './topics'

import { clamp } from './format'

const uid = () => Math.random().toString(36).slice(2, 9)

export function bankFor(nicheId: NicheId): TopicSeed[] {
  return TOPIC_BANK[nicheId] ?? TOPIC_BANK.other
}

/**
 * Picks a topic this channel has never used. Only when the niche pool is
 * exhausted does it fall back, and it flags that fallback so the UI can say so
 * rather than pretending the topic is fresh.
 */
export function pickTopic(
  nicheId: NicheId,
  used: string[],
): { seed: TopicSeed; reused: boolean } {
  const bank = bankFor(nicheId)
  const unused = bank.filter((t) => !used.includes(t.topic))
  if (unused.length > 0) {
    return { seed: unused[Math.floor(Math.random() * unused.length)], reused: false }
  }
  return { seed: bank[Math.floor(Math.random() * bank.length)], reused: true }
}

export function visualLabel(styleId: VisualStyleId, text: string): string {
  const key = text
    .replace(/[^a-zA-Z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(' ')
    .toLowerCase()

  switch (styleId) {
    case 'whiteboard':
      return `Marker line: “${key}”`
    case 'stock':
      return `B-roll: ${key}`
    case 'gameplay':
      return `Gameplay: ${key} run`
    case 'gta':
      return `Open-world: ${key} sequence`
  }
}

export function buildScript(seed: TopicSeed, styleId: VisualStyleId): ScriptLine[] {
  let cursor = 0
  return seed.lines.map((text) => {
    const duration = clamp(text.length / 14.5, 2.4, 5.4)
    const line: ScriptLine = {
      id: `ln-${uid()}`,
      text,
      startSec: Math.round(cursor * 10) / 10,
      endSec: Math.round((cursor + duration) * 10) / 10,
      visual: visualLabel(styleId, text),
    }
    cursor += duration + 0.12
    return line
  })
}

export function buildDescription(seed: TopicSeed, nicheName: string): string {
  const opener = seed.lines.slice(0, 2).join(' ')
  return [
    seed.hook,
    '',
    opener,
    '',
    `Part of a daily ${nicheName.toLowerCase()} series — one Short a day, no repeats.`,
    '',
    seed.tags.map((t) => `#${t.replace(/\s+/g, '')}`).join(' '),
  ].join('\n')
}

export interface CreateShortOptions {
  date: string
  usedTopics: string[]
  id?: string
}

/** Builds a complete Short: topic, script, visuals, voice and caption preset. */
export function createShort(channel: Channel, opts: CreateShortOptions): Short {
  const { seed, reused } = pickTopic(channel.nicheId, opts.usedTopics)
  const script = buildScript(seed, channel.styleId)
  const durationSec = script.length ? script[script.length - 1].endSec : 0

  return {
    id: opts.id ?? `s-${uid()}`,
    channelId: channel.id,
    date: opts.date,
    topic: seed.topic,
    title: seed.title,
    hook: seed.hook,
    description: buildDescription(seed, channel.niche),
    tags: seed.tags,
    script,
    styleId: channel.styleId,
    captionPresetId: channel.captionPresetId,
    voiceId: channel.voiceId,
    status: 'in_review',
    stage: 5,
    durationSec: Math.round(durationSec),
    scheduledFor: null,
    publishedAt: null,
    views: null,
    likes: null,
    retentionPct: null,
    notes: '',
    topicReused: reused,
  }
}

/** A regenerated Short keeps its slot but gets a brand new topic and script. */
export function regenerateContent(
  channel: Channel,
  usedTopics: string[],
): Partial<Short> {
  const { seed, reused } = pickTopic(channel.nicheId, usedTopics)
  const script = buildScript(seed, channel.styleId)
  const durationSec = script.length ? script[script.length - 1].endSec : 0
  return {
    topic: seed.topic,
    title: seed.title,
    hook: seed.hook,
    description: buildDescription(seed, channel.niche),
    tags: seed.tags,
    script,
    styleId: channel.styleId,
    captionPresetId: channel.captionPresetId,
    voiceId: channel.voiceId,
    durationSec: Math.round(durationSec),
    status: 'in_review',
    stage: 5,
    notes: '',
    topicReused: reused,
  }
}
