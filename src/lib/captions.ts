import type { ScriptLine } from './types'

import { clamp } from './format'

export interface CaptionWord {
  word: string
  start: number
  end: number
  lineId: string
}

/**
 * Word-by-word caption timing.
 *
 * A line's time budget is split across its words in proportion to how long each
 * word takes to say, so the caption lands on the beat instead of sliding through
 * the whole line at once.
 */
export function buildWordTimeline(script: ScriptLine[]): CaptionWord[] {
  const out: CaptionWord[] = []

  for (const line of script) {
    const words = line.text.split(/\s+/).filter(Boolean)
    if (words.length === 0) continue

    const weights = words.map((w) => clamp(w.replace(/[^a-zA-Z0-9']/g, '').length, 2, 12))
    const total = weights.reduce((sum, w) => sum + w, 0)
    const span = Math.max(0.4, line.endSec - line.startSec)

    let cursor = line.startSec
    words.forEach((word, i) => {
      const duration = (weights[i] / total) * span
      out.push({
        word,
        start: Math.round(cursor * 1000) / 1000,
        end: Math.round((cursor + duration) * 1000) / 1000,
        lineId: line.id,
      })
      cursor += duration
    })
  }

  return out
}

export function activeWordIndex(words: CaptionWord[], time: number): number {
  for (let i = 0; i < words.length; i += 1) {
    if (time >= words[i].start && time < words[i].end) return i
  }
  return words.length > 0 && time >= words[words.length - 1].end ? words.length - 1 : -1
}
