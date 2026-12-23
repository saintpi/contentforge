import { useEffect, useMemo, useRef, useState } from 'react'

import { Icon } from './Icon'
import { activeWordIndex, buildWordTimeline } from '../lib/captions'
import { findPreset, findStyle } from '../lib/data'
import { fmtTime } from '../lib/format'
import type { Short } from '../lib/types'

/**
 * The transmission window: a 9:16 frame showing the finished Short with
 * word-by-word captions running on a simulated timeline.
 *
 * Nothing here is a rendered video. The captions are timed from the script and
 * advanced by a local clock, which is what the real caption pass would output.
 */
export function ShortPreview({
  short,
  className = '',
  compact = false,
}: {
  short: Short
  className?: string
  compact?: boolean
}) {
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const rafRef = useRef(0)

  const style = findStyle(short.styleId)
  const preset = findPreset(short.captionPresetId)
  const duration = Math.max(1, short.durationSec)

  const words = useMemo(() => buildWordTimeline(short.script), [short.script])

  const activeWord = activeWordIndex(words, time)
  const activeLineId = activeWord >= 0 ? words[activeWord]?.lineId : null

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const tick = (now: number) => {
      const delta = (now - last) / 1000
      last = now
      setTime((prev) => Math.min(duration, prev + delta))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [playing, duration])

  useEffect(() => {
    if (time >= duration) setPlaying(false)
  }, [time, duration])

  useEffect(() => {
    setPlaying(false)
    setTime(0)
  }, [short.id])

  const lineWords = words.filter((w) => w.lineId === activeLineId)
  const currentLine = short.script.find((l) => l.id === activeLineId)
  const spokenLine = currentLine?.text ?? short.script[0]?.text ?? short.hook

  /**
   * A whiteboard writes across the top of the frame, so its captions always sit
   * low. Photographed styles follow the preset's own placement.
   */
  const captionPosition = style.media ? preset.position : 'bottom'

  const toggle = () => {
    if (time >= duration) setTime(0)
    setPlaying((p) => !p)
  }

  const captionClass = (index: number) => {
    const on = index === activeWord
    switch (preset.emphasis) {
      case 'pop':
        return on
          ? 'rounded-[4px] bg-signal px-1 text-signal-ink scale-[1.06]'
          : 'text-white'
      case 'signal':
        return on ? 'text-signal' : 'text-white'
      case 'clean':
        return on ? 'text-white underline decoration-signal decoration-2 underline-offset-2' : 'text-white/85'
      case 'low':
        return on ? 'text-ink' : 'text-ink-3'
    }
  }

  const sizeClass = preset.emphasis === 'pop' ? 'text-[15px]' : preset.emphasis === 'low' ? 'text-[10px]' : 'text-[12px]'
  const weightClass = preset.emphasis === 'pop' ? 'font-black uppercase tracking-tight' : preset.emphasis === 'low' ? 'font-normal' : 'font-semibold'

  return (
    <div className={`relative overflow-hidden rounded-[var(--radius-md)] border border-line bg-black ${className}`}>
      <div className="relative aspect-[9/16] w-full">
        {/* ---------------------------------------------------- visual layer */}
        {style.media ? (
          <>
            <img
              src={style.media}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/70" />
          </>
        ) : (
          <Whiteboard topic={short.topic} line={spokenLine} />
        )}

        {/* ------------------------------------------------------- top strip */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-2.5 pt-2.5">
          <span className="rounded-[3px] border border-white/15 bg-black/45 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.16em] text-white/85 backdrop-blur-sm">
            {compact ? style.label : `${style.label} · PREVIEW`}
          </span>
          <span className="rounded-[3px] border border-white/15 bg-black/45 px-1.5 py-0.5 font-mono text-[9px] text-white/75 backdrop-blur-sm">
            9:16 · {fmtTime(duration)}
          </span>
        </div>

        {/* --------------------------------------------------------- caption */}
        <div
          className={`absolute inset-x-2 flex flex-wrap justify-center gap-x-1 gap-y-0.5 px-1 text-center leading-tight ${
            captionPosition === 'middle' ? 'top-1/2 -translate-y-1/2' : 'bottom-14'
          }`}
        >
          {lineWords.length > 0 ? (
            lineWords.map((w, i) => (
              <span
                key={`${w.lineId}-${i}`}
                className={`${sizeClass} ${weightClass} ${captionClass(i)} transition-[color,transform,background-color] duration-150 ${
                  preset.emphasis === 'pop' ? 'text-shadow-[0_2px_10px_rgba(0,0,0,0.75)]' : ''
                }`}
              >
                {w.word}
              </span>
            ))
          ) : (
            <span className="font-display text-[12px] text-white/70">{short.hook}</span>
          )}
        </div>

        {/* --------------------------------------------------------- controls */}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 px-2.5 pb-2.5">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause preview' : 'Play preview'}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
          >
            <Icon name={playing ? 'pause' : 'play'} size={12} />
          </button>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-signal transition-[width] duration-100"
              style={{ width: `${Math.min(100, (time / duration) * 100)}%` }}
            />
          </div>
          <span className="shrink-0 font-mono text-[9.5px] text-white/70 tabular-nums">
            {fmtTime(time)}/{fmtTime(duration)}
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * The whiteboard style is drawn rather than photographed: warm paper, a marker
 * headline and a hand-drawn underline.
 */
function Whiteboard({ topic, line }: { topic: string; line: string }) {
  return (
    <div className="absolute inset-0 bg-[#ece8dd]">
      <div
        className="absolute inset-0 opacity-[0.28]"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgba(60,90,120,0.14) 1px, transparent 1px)',
          backgroundSize: '100% 34px',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#f4f1e8] via-[#ece8dd] to-[#ded9ca]" />

      <div className="relative flex h-full flex-col justify-start px-5 pt-[15%]">
        <p className="font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#7b6f57]">
          {topic.slice(0, 42)}
        </p>
        <p className="mt-2 line-clamp-4 font-editorial text-[17px] italic leading-[1.2] text-[#1d2733]">
          {line.replace(/[“”]/g, '')}
        </p>
        <svg className="mt-1.5 h-3 w-[78%]" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M2 8 C 40 3, 74 10, 112 6 S 176 4, 198 8"
            fill="none"
            stroke="#c0392b"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <div className="mt-3 flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#c0392b]" />
          <span className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#7b6f57]">
            whiteboard · hand drawn
          </span>
        </div>
      </div>
    </div>
  )
}
