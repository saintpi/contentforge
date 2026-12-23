import type { ReactNode } from 'react'

export type IconName =
  | 'play'
  | 'pause'
  | 'back'
  | 'forward'
  | 'search'
  | 'plus'
  | 'upload'
  | 'link'
  | 'film'
  | 'scissors'
  | 'type'
  | 'frame'
  | 'sparkle'
  | 'download'
  | 'check'
  | 'close'
  | 'chevronDown'
  | 'chevronRight'
  | 'arrowLeft'
  | 'sliders'
  | 'grid'
  | 'trash'
  | 'undo'
  | 'redo'
  | 'lock'
  | 'volume'
  | 'mute'
  | 'expand'
  | 'clock'
  | 'dots'
  | 'alert'
  | 'info'
  | 'keyboard'
  | 'refresh'
  | 'captions'
  | 'split'
  | 'pip'
  | 'layers'
  | 'eye'
  | 'trend'
  | 'target'
  | 'bolt'
  | 'folder'
  | 'queue'
  | 'waveform'
  | 'zoomIn'
  | 'calendar'
  | 'mic'
  | 'globe'
  | 'youtube'
  | 'crown'
  | 'pencil'
  | 'send'
  | 'settings'
  | 'tv'
  | 'checklist'
  | 'shield'
  | 'sun'
  | 'moon'

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const GLYPHS: Record<IconName, ReactNode> = {
  play: <path d="M7 4.8v14.4l12-7.2z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="3.6" height="14" rx="1.1" fill="currentColor" stroke="none" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  back: (
    <>
      <path d="M18 5.5v13L8 12z" fill="currentColor" stroke="none" />
      <path d="M6 5v14" />
    </>
  ),
  forward: (
    <>
      <path d="M6 5.5v13L16 12z" fill="currentColor" stroke="none" />
      <path d="M18 5v14" />
    </>
  ),
  search: (
    <>
      <circle cx="10.6" cy="10.6" r="6.1" />
      <path d="m15.4 15.4 4.1 4.1" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4.5" />
      <path d="m7.5 9 4.5-4.5L16.5 9" />
      <path d="M4.5 15.5v2.6a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.6" />
    </>
  ),
  link: (
    <>
      <path d="M10.4 13.6a3.6 3.6 0 0 0 5.4.4l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1.5 1.5" />
      <path d="M13.6 10.4a3.6 3.6 0 0 0-5.4-.4l-2.6 2.6a3.6 3.6 0 1 0 5.1 5.1l1.5-1.5" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
      <path d="M7.5 4.5v15M16.5 4.5v15M3 12h18M3 8.2h4.5M3 15.8h4.5M16.5 8.2H21M16.5 15.8H21" />
    </>
  ),
  scissors: (
    <>
      <circle cx="6.5" cy="6.5" r="2.6" />
      <circle cx="6.5" cy="17.5" r="2.6" />
      <path d="M8.7 8.2 20 18M20 6 8.7 15.8" />
    </>
  ),
  type: (
    <>
      <path d="M5 6.5V5h14v1.5" />
      <path d="M12 5v14M9 19h6" />
    </>
  ),
  frame: (
    <>
      <path d="M7 3.5v17M17 3.5v17M3.5 7h17M3.5 17h17" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9z" />
      <path d="M18.5 4v3M20 5.5h-3" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 17.5v1a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1" />
    </>
  ),
  check: <path d="m5 12.6 4.6 4.6L19 6.8" />,
  close: (
    <>
      <path d="M6 6l12 12M18 6 6 18" />
    </>
  ),
  chevronDown: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  chevronRight: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2.2" />
      <circle cx="10" cy="17" r="2.2" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 6.5h15M9.5 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7" />
      <path d="M6.6 6.5 7.5 19a1.6 1.6 0 0 0 1.6 1.5h5.8a1.6 1.6 0 0 0 1.6-1.5l.9-12.5" />
      <path d="M10.5 10v6.5M13.5 10v6.5" />
    </>
  ),
  undo: (
    <>
      <path d="M4 9h9.5a5.5 5.5 0 1 1 0 11H8" />
      <path d="m8 4.5-4 4.5 4 4.5" />
    </>
  ),
  redo: (
    <>
      <path d="M20 9h-9.5a5.5 5.5 0 1 0 0 11H16" />
      <path d="m16 4.5 4 4.5-4 4.5" />
    </>
  ),
  lock: (
    <>
      <rect x="4.8" y="10.5" width="14.4" height="9.2" rx="2.2" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
    </>
  ),
  volume: (
    <>
      <path d="M4.5 9.5h3L12 6v12l-4.5-3.5h-3z" />
      <path d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18 7a7 7 0 0 1 0 10" />
    </>
  ),
  mute: (
    <>
      <path d="M4.5 9.5h3L12 6v12l-4.5-3.5h-3z" />
      <path d="m16 10 4.5 4.5M20.5 10 16 14.5" />
    </>
  ),
  expand: (
    <>
      <path d="M9 4.5H4.5V9M15 4.5h4.5V9M15 19.5h4.5V15M9 19.5H4.5V15" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.4V12l3 1.8" />
    </>
  ),
  dots: (
    <>
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5 21 19.5H3z" />
      <path d="M12 10v4M12 16.6v.1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 11v5M12 8.2v.1" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.8" y="6" width="18.4" height="12" rx="2.2" />
      <path d="M6.5 9.5h.1M10 9.5h.1M13.5 9.5h.1M17 9.5h.1M6.5 13h.1M17 13h.1M9.5 13h5" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20.5 4v4.5H16" />
    </>
  ),
  captions: (
    <>
      <rect x="2.8" y="5" width="18.4" height="14" rx="2.4" />
      <path d="M10 10.2a2.6 2.6 0 1 0 0 3.6M17.5 10.2a2.6 2.6 0 1 0 0 3.6" />
    </>
  ),
  split: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" />
      <path d="M12 4.5v15" />
    </>
  ),
  pip: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
      <rect x="12" y="12" width="7" height="5.5" rx="1.2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3.5 8.5 4.6L12 12.7 3.5 8.1z" />
      <path d="m3.5 12.4 8.5 4.6 8.5-4.6M3.5 16.5l8.5 4.6 8.5-4.6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.6 12S6 6.2 12 6.2 21.4 12 21.4 12 18 17.8 12 17.8 2.6 12 2.6 12Z" />
      <circle cx="12" cy="12" r="2.9" />
    </>
  ),
  trend: (
    <>
      <path d="M3.5 16.5 9 11l3.5 3.5L20.5 6.5" />
      <path d="M15.5 6.5h5v5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4" />
    </>
  ),
  bolt: <path d="M13.4 2.8 4.8 13.4h6L10.6 21.2l8.6-10.6h-6z" />,
  folder: (
    <>
      <path d="M3.5 6.8a2 2 0 0 1 2-2h3.3l2 2.4h7.7a2 2 0 0 1 2 2v8.4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </>
  ),
  queue: (
    <>
      <path d="M4 7h16M4 12h16M4 17h9" />
      <circle cx="17.5" cy="17" r="2.4" />
    </>
  ),
  waveform: (
    <>
      <path d="M3 12h1.6M7 8.4v7.2M10.4 5.6v12.8M13.8 8.8v6.4M17.2 6.6v10.8M20.6 10.2v3.6" />
    </>
  ),
  zoomIn: (
    <>
      <circle cx="10.6" cy="10.6" r="6.1" />
      <path d="m15.4 15.4 4.1 4.1" />
      <path d="M10.6 7.9v5.4M7.9 10.6h5.4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.4" />
      <path d="M3.5 9.8h17M8 3.2v3.4M16 3.2v3.4" />
      <path d="M7.8 13.4h2.4M7.8 16.8h2.4M13.8 13.4h2.4" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="2.8" width="6" height="11.4" rx="3" />
      <path d="M5.5 11.4a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.9v3.3M9 21.2h6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M3.6 12h16.8" />
      <path d="M12 3.6c2.1 2.3 3.3 5.2 3.3 8.4S14.1 18.1 12 20.4c-2.1-2.3-3.3-5.2-3.3-8.4S9.9 5.9 12 3.6Z" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.6" y="5.4" width="18.8" height="13.2" rx="4" />
      <path d="m10.2 9.4 5.4 2.6-5.4 2.6z" fill="currentColor" stroke="none" />
    </>
  ),
  crown: (
    <>
      <path d="M3.6 7.6 7 12l5-7 5 7 3.4-4.4v11H3.6z" />
      <path d="M3.6 20.4h16.8" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L19.2 8.8a2.2 2.2 0 0 0-3.1-3.1L4.9 16.9z" />
      <path d="m14.8 7.2 3.1 3.1" />
    </>
  ),
  send: (
    <>
      <path d="M21 3.6 10.6 14" />
      <path d="M21 3.6 14.5 21l-3.9-7-7-3.9z" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 14.6a1.6 1.6 0 0 0 .3 1.8l.1.1a1.9 1.9 0 1 1-2.7 2.7l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.3a1.9 1.9 0 1 1-3.8 0v-.2a1.6 1.6 0 0 0-2.8-1.1l-.1.1a1.9 1.9 0 1 1-2.7-2.7l.1-.1a1.6 1.6 0 0 0-1.1-2.7h-.3a1.9 1.9 0 0 1 0-3.8h.2a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a1.9 1.9 0 1 1 2.7-2.7l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5v-.3a1.9 1.9 0 1 1 3.8 0v.2a1.6 1.6 0 0 0 2.7 1.1l.1-.1a1.9 1.9 0 1 1 2.7 2.7l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.3a1.9 1.9 0 0 1 0 3.8h-.2a1.6 1.6 0 0 0-1.5 1z" />
    </>
  ),
  tv: (
    <>
      <rect x="2.6" y="6.8" width="18.8" height="13" rx="2.4" />
      <path d="m8.4 2.8 3.6 4 3.6-4" />
    </>
  ),
  checklist: (
    <>
      <path d="m3 6.4 1.8 1.8L8 4.6" />
      <path d="m3 13.4 1.8 1.8L8 11.6" />
      <path d="m3 20.4 1.8 1.8L8 18.6" />
      <path d="M11.5 6.6h9.5M11.5 13.6h9.5M11.5 20.6h9.5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.8 6v6c0 4.4 3 8.2 7.2 9 4.2-.8 7.2-4.6 7.2-9V6z" />
      <path d="m9.2 12 2 2 3.6-3.8" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.5v2M12 19.5v2M4.4 4.4l1.4 1.4m12.4 12.4 1.4 1.4M2.5 12h2m15 0h2M4.4 19.6l1.4-1.4M18.2 5.8l1.4-1.4" />
    </>
  ),
  moon: <path d="M20.3 15.2A8.2 8.2 0 0 1 8.8 3.7 8.7 8.7 0 1 0 20.3 15.2Z" />,
}

export function Icon({
  name,
  size = 18,
  className = '',
  title,
}: {
  name: IconName
  size?: number
  className?: string
  title?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <g {...STROKE}>{GLYPHS[name]}</g>
    </svg>
  )
}
