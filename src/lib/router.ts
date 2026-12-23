import { useEffect, useState } from 'react'

export type Route =
  | { name: 'today' }
  | { name: 'queue' }
  | { name: 'channels' }
  | { name: 'settings' }
  | { name: 'clip-empire' }
  | { name: 'short'; shortId: string }

export function parseRoute(path: string): Route {
  const clean = path.replace(/^#/, '').replace(/^\/+/, '')
  const parts = clean.split('/').filter(Boolean)

  if (parts.length === 0) return { name: 'today' }
  if (parts[0] === 'queue') return { name: 'queue' }
  if (parts[0] === 'channels') return { name: 'channels' }
  if (parts[0] === 'settings') return { name: 'settings' }
  if (parts[0] === 'clip-empire') return { name: 'clip-empire' }
  if (parts[0] === 's' && parts[1]) return { name: 'short', shortId: parts[1] }
  return { name: 'today' }
}

export function navigate(to: string) {
  const next = to.startsWith('#') ? to : `#${to.startsWith('/') ? to : `/${to}`}`
  if (window.location.hash === next) return
  window.location.hash = next
}

export function useRoute(): Route {
  const [path, setPath] = useState(() => window.location.hash)

  useEffect(() => {
    const onChange = () => setPath(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return parseRoute(path)
}
