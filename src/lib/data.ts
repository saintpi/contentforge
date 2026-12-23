import type {
  CaptionPreset,
  Channel,
  NichePreset,
  PlanId,
  Short,
  ShortStatus,
  TopicSeed,
  Voice,
  VisualStyle,
  WorkspacePrefs,
} from './types'
import { TOPIC_BANK } from './topics'
import { buildDescription, buildScript } from './generate'
import { addDays, isoDate, startOfDay, zonedTimeToUtc } from './format'

/* ------------------------------------------------------------- catalogues */

export const VOICES: Voice[] = [
  { id: 'v-calm-us', name: 'Calm', accent: 'US English', tone: 'Warm, unhurried', note: 'The default narrator' },
  { id: 'v-energy-us', name: 'Energetic', accent: 'US English', tone: 'Punchy, fast', note: 'Best for hot takes' },
  { id: 'v-deep-us', name: 'Deep', accent: 'US English', tone: 'Low, cinematic', note: 'Story and lore' },
  { id: 'v-bright-us', name: 'Bright', accent: 'US English', tone: 'Friendly, light', note: 'Explainer friendly' },
  { id: 'v-calm-uk', name: 'Calm', accent: 'UK English', tone: 'Measured', note: 'Documentary feel' },
  { id: 'v-neutral', name: 'Neutral', accent: 'International', tone: 'Even and plain', note: 'Widest audience' },
]

export const CAPTION_PRESETS: CaptionPreset[] = [
  {
    id: 'bold',
    name: 'Bold',
    description: 'Heavy weight, big pop on every word',
    emphasis: 'pop',
    position: 'middle',
  },
  {
    id: 'signal',
    name: 'Signal',
    description: 'Clean white with one lime accent word',
    emphasis: 'signal',
    position: 'bottom',
  },
  {
    id: 'clean',
    name: 'Clean',
    description: 'Lower third, quiet and readable',
    emphasis: 'clean',
    position: 'bottom',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Small, centred, out of the way',
    emphasis: 'low',
    position: 'bottom',
  },
]

export const VISUAL_STYLES: VisualStyle[] = [
  {
    id: 'whiteboard',
    name: 'Whiteboard',
    description: 'Hand-drawn explainer, marker on white',
    media: null,
    label: 'WHITEBOARD',
  },
  {
    id: 'stock',
    name: 'Stock footage',
    description: 'Real B-roll matched to each line',
    media: '/media/style-stock.png',
    label: 'STOCK FOOTAGE',
  },
  {
    id: 'gameplay',
    name: 'Gameplay',
    description: 'Open-world runs with a HUD overlay',
    media: '/media/style-gameplay.png',
    label: 'GAMEPLAY',
  },
  {
    id: 'gta',
    name: 'Cinematic gameplay',
    description: 'High-production open-world sequences',
    media: '/media/style-gta.png',
    label: 'GAMEPLAY',
  },
]

export const NICHES: NichePreset[] = [
  { id: 'ai-tech', name: 'AI & Tech', blurb: 'Models, tools and what changes next.' },
  { id: 'business', name: 'Business & Startups', blurb: 'How companies actually make money.' },
  { id: 'marketing', name: 'Marketing & Growth', blurb: 'Tactics that survive the algorithm.' },
  { id: 'productivity', name: 'Productivity', blurb: 'Systems for getting one thing done.' },
  { id: 'finance', name: 'Personal Finance', blurb: 'The story behind everyday prices.' },
  { id: 'health', name: 'Health & Fitness', blurb: 'Evidence, myth and routine.' },
  { id: 'education', name: 'Education', blurb: 'How a thing is taught and learned.' },
  { id: 'other', name: 'Your own niche', blurb: 'Type anything — the plan follows your topic.' },
]

export const TIMEZONES: { id: string; label: string }[] = [
  { id: 'America/Los_Angeles', label: 'Los Angeles' },
  { id: 'America/Denver', label: 'Denver' },
  { id: 'America/Chicago', label: 'Chicago' },
  { id: 'America/New_York', label: 'New York' },
  { id: 'America/Sao_Paulo', label: 'São Paulo' },
  { id: 'Europe/London', label: 'London' },
  { id: 'Europe/Dublin', label: 'Dublin' },
  { id: 'Europe/Berlin', label: 'Berlin' },
  { id: 'Europe/Madrid', label: 'Madrid' },
  { id: 'Africa/Lagos', label: 'Lagos' },
  { id: 'Asia/Dubai', label: 'Dubai' },
  { id: 'Asia/Kolkata', label: 'Kolkata' },
  { id: 'Asia/Singapore', label: 'Singapore' },
  { id: 'Asia/Tokyo', label: 'Tokyo' },
  { id: 'Australia/Sydney', label: 'Sydney' },
  { id: 'UTC', label: 'UTC' },
]

export const PLANS: Record<PlanId, { label: string; channels: number; price: string; note: string }> = {
  starter: {
    label: 'Starter',
    channels: 1,
    price: '$99/mo',
    note: 'One channel, one Short a day.',
  },
  pro: {
    label: 'Pro',
    channels: 10,
    price: '$297/mo',
    note: 'Up to 10 channels, plus Clip Empire.',
  },
}

export const DEFAULT_PREFS: WorkspacePrefs = {
  voiceId: 'v-calm-us',
  styleId: 'whiteboard',
  captionPresetId: 'bold',
  postTime: '09:00',
  timezone: 'America/New_York',
}

/* ------------------------------------------------------------------ seeds */

export const SEED_CHANNELS: Channel[] = [
  {
    id: 'ch-finance',
    name: 'Daily Personal Finance',
    handle: '@dailyfinance',
    niche: 'Personal Finance',
    nicheId: 'finance',
    audience: 'Curious people who like the story behind everyday prices.',
    voiceId: 'v-calm-us',
    styleId: 'whiteboard',
    captionPresetId: 'bold',
    timezone: 'America/New_York',
    postTime: '09:00',
    reviewRequired: true,
    autoPublish: false,
    connected: false,
    plan: 'pro',
    createdAt: '2026-08-02T10:00:00Z',
  },
  {
    id: 'ch-ai',
    name: 'AI & Everything Else',
    handle: '@aitakesdaily',
    niche: 'AI & Tech',
    nicheId: 'ai-tech',
    audience: 'Builders and curious operators who want the useful half of AI news.',
    voiceId: 'v-energy-us',
    styleId: 'stock',
    captionPresetId: 'signal',
    timezone: 'Europe/London',
    postTime: '18:00',
    reviewRequired: false,
    autoPublish: true,
    connected: true,
    plan: 'pro',
    createdAt: '2026-09-14T10:00:00Z',
  },
  {
    id: 'ch-night',
    name: 'Night Drive Stories',
    handle: '@nightdrivestories',
    niche: 'True Crime & Nightlife',
    nicheId: 'other',
    audience: 'Late-night scrollers who like short crime and city stories.',
    voiceId: 'v-deep-us',
    styleId: 'gameplay',
    captionPresetId: 'clean',
    timezone: 'America/Los_Angeles',
    postTime: '20:00',
    reviewRequired: true,
    autoPublish: false,
    connected: false,
    plan: 'pro',
    createdAt: '2026-10-30T10:00:00Z',
  },
]

function seedShort(opts: {
  id: string
  channel: Channel
  day: Date
  seed: TopicSeed
  status: ShortStatus
  stage: number
  scheduledFor?: string | null
  publishedAt?: string | null
  views?: number | null
  likes?: number | null
  retentionPct?: number | null
  notes?: string
}): Short {
  const script = buildScript(opts.seed, opts.channel.styleId)
  const durationSec = script.length ? script[script.length - 1].endSec : 0
  return {
    id: opts.id,
    channelId: opts.channel.id,
    date: isoDate(opts.day),
    topic: opts.seed.topic,
    title: opts.seed.title,
    hook: opts.seed.hook,
    description: buildDescription(opts.seed, opts.channel.niche),
    tags: opts.seed.tags,
    script,
    styleId: opts.channel.styleId,
    captionPresetId: opts.channel.captionPresetId,
    voiceId: opts.channel.voiceId,
    status: opts.status,
    stage: opts.stage,
    durationSec: Math.round(durationSec),
    scheduledFor: opts.scheduledFor ?? null,
    publishedAt: opts.publishedAt ?? null,
    views: opts.views ?? null,
    likes: opts.likes ?? null,
    retentionPct: opts.retentionPct ?? null,
    notes: opts.notes ?? '',
    topicReused: false,
  }
}

function slot(channel: Channel, day: Date): string {
  return zonedTimeToUtc(isoDate(day), channel.postTime, channel.timezone).toISOString()
}

function buildSeedShorts(): Short[] {
  const today = startOfDay(new Date())
  const finance = SEED_CHANNELS[0]
  const ai = SEED_CHANNELS[1]
  const night = SEED_CHANNELS[2]
  const bank = TOPIC_BANK

  return [
    // Daily Personal Finance — review is on, so today waits for a human.
    seedShort({
      id: 's-fin-today',
      channel: finance,
      day: today,
      seed: bank.finance[0],
      status: 'in_review',
      stage: 5,
    }),
    seedShort({
      id: 's-fin-d1',
      channel: finance,
      day: addDays(today, -1),
      seed: bank.finance[2],
      status: 'published',
      stage: 6,
      publishedAt: slot(finance, addDays(today, -1)),
      views: 18400,
      likes: 1420,
      retentionPct: 61,
    }),
    seedShort({
      id: 's-fin-d2',
      channel: finance,
      day: addDays(today, -2),
      seed: bank.finance[1],
      status: 'published',
      stage: 6,
      publishedAt: slot(finance, addDays(today, -2)),
      views: 9120,
      likes: 640,
      retentionPct: 48,
    }),
    seedShort({
      id: 's-fin-d3',
      channel: finance,
      day: addDays(today, -3),
      seed: bank.finance[3],
      status: 'published',
      stage: 6,
      publishedAt: slot(finance, addDays(today, -3)),
      views: 24300,
      likes: 2110,
      retentionPct: 67,
    }),
    seedShort({
      id: 's-fin-plus1',
      channel: finance,
      day: addDays(today, 1),
      seed: bank.finance[4],
      status: 'scheduled',
      stage: 5,
      scheduledFor: slot(finance, addDays(today, 1)),
    }),
    seedShort({
      id: 's-fin-plus2',
      channel: finance,
      day: addDays(today, 2),
      seed: bank.finance[5],
      status: 'scheduled',
      stage: 5,
      scheduledFor: slot(finance, addDays(today, 2)),
    }),

    // The AI channel runs auto-publish, so today is already scheduled.
    seedShort({
      id: 's-ai-today',
      channel: ai,
      day: today,
      seed: bank['ai-tech'][0],
      status: 'scheduled',
      stage: 5,
      scheduledFor: slot(ai, today),
    }),
    seedShort({
      id: 's-ai-d1',
      channel: ai,
      day: addDays(today, -1),
      seed: bank['ai-tech'][2],
      status: 'published',
      stage: 6,
      publishedAt: slot(ai, addDays(today, -1)),
      views: 31200,
      likes: 2400,
      retentionPct: 58,
    }),
    seedShort({
      id: 's-ai-d2',
      channel: ai,
      day: addDays(today, -2),
      seed: bank['ai-tech'][4],
      status: 'published',
      stage: 6,
      publishedAt: slot(ai, addDays(today, -2)),
      views: 12700,
      likes: 880,
      retentionPct: 44,
    }),

    // The night channel came back from review with a note.
    seedShort({
      id: 's-night-today',
      channel: night,
      day: today,
      seed: bank.other[0],
      status: 'revision',
      stage: 4,
      notes: 'The hook lands too late — the first line needs to be under three seconds.',
    }),
    seedShort({
      id: 's-night-d1',
      channel: night,
      day: addDays(today, -1),
      seed: bank.other[1],
      status: 'published',
      stage: 6,
      publishedAt: slot(night, addDays(today, -1)),
      views: 15600,
      likes: 1180,
      retentionPct: 52,
    }),
    seedShort({
      id: 's-night-plus1',
      channel: night,
      day: addDays(today, 1),
      seed: bank.other[3],
      status: 'scheduled',
      stage: 5,
      scheduledFor: slot(night, addDays(today, 1)),
    }),
  ]
}

export const SEED_SHORTS: Short[] = buildSeedShorts()

export function findVoice(id: string): Voice {
  return VOICES.find((v) => v.id === id) ?? VOICES[0]
}

export function findPreset(id: string): CaptionPreset {
  return CAPTION_PRESETS.find((p) => p.id === id) ?? CAPTION_PRESETS[0]
}

export function findStyle(id: string): VisualStyle {
  return VISUAL_STYLES.find((s) => s.id === id) ?? VISUAL_STYLES[0]
}

export function findNiche(id: string): NichePreset {
  return NICHES.find((n) => n.id === id) ?? NICHES[NICHES.length - 1]
}
