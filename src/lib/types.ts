/*
 * Clipsly-style faceless Shorts automation domain.
 *
 * The unit of work is a Short: one researched topic, one script, one voiceover,
 * one caption pass and one publishing slot. Channels own the configuration that
 * decides how those Shorts are planned.
 */

export type NicheId =
  | 'ai-tech'
  | 'business'
  | 'marketing'
  | 'productivity'
  | 'finance'
  | 'health'
  | 'education'
  | 'other'

export type VisualStyleId = 'whiteboard' | 'stock' | 'gameplay' | 'gta'

export type CaptionPresetId = 'bold' | 'signal' | 'clean' | 'minimal'

export type ShortStatus = 'in_review' | 'revision' | 'approved' | 'scheduled' | 'published'

export type PlanId = 'starter' | 'pro'

export interface Voice {
  id: string
  name: string
  accent: string
  tone: string
  note: string
}

export interface CaptionPreset {
  id: CaptionPresetId
  name: string
  description: string
  emphasis: 'pop' | 'signal' | 'clean' | 'low'
  position: 'top' | 'middle' | 'bottom'
}

export interface VisualStyle {
  id: VisualStyleId
  name: string
  description: string
  /** null means the frame is drawn in CSS rather than photographed. */
  media: string | null
  label: string
}

export interface NichePreset {
  id: NicheId
  name: string
  blurb: string
}

export interface Channel {
  id: string
  name: string
  handle: string
  /** Free text — the creator types their own topic. */
  niche: string
  nicheId: NicheId
  audience: string
  voiceId: string
  styleId: VisualStyleId
  captionPresetId: CaptionPresetId
  timezone: string
  /** HH:MM in the channel's own timezone. */
  postTime: string
  /** When true a Short waits for a human OK before it can be scheduled. */
  reviewRequired: boolean
  autoPublish: boolean
  connected: boolean
  plan: PlanId
  createdAt: string
}

export interface ScriptLine {
  id: string
  text: string
  startSec: number
  endSec: number
  /** What the visual shows for this line. */
  visual: string
}

export interface TopicSeed {
  topic: string
  title: string
  hook: string
  lines: string[]
  tags: string[]
}

/** Workspace-wide defaults applied to any newly created channel. */
export interface WorkspacePrefs {
  voiceId: string
  styleId: VisualStyleId
  captionPresetId: CaptionPresetId
  postTime: string
  timezone: string
}

export interface Short {
  id: string
  channelId: string
  /** Local calendar day the Short belongs to. */
  date: string
  topic: string
  title: string
  hook: string
  description: string
  tags: string[]
  script: ScriptLine[]
  styleId: VisualStyleId
  captionPresetId: CaptionPresetId
  voiceId: string
  status: ShortStatus
  /** How many pipeline stages are done (0–6). */
  stage: number
  durationSec: number
  scheduledFor: string | null
  publishedAt: string | null
  views: number | null
  likes: number | null
  retentionPct: number | null
  notes: string
  /** True when the topic bank for this niche ran dry and a topic was reused. */
  topicReused: boolean
}

export interface Toast {
  id: string
  tone: 'info' | 'success' | 'warn'
  title: string
  detail?: string
}
