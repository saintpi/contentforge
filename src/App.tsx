import { useEffect, useState } from 'react'

import { AppShell } from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider, useAuth } from './lib/authContext'
import { setPersistUserId } from './lib/persist'
import { useRoute } from './lib/router'
import { StoreProvider } from './lib/store'
import { AdminUsersView } from './views/AdminUsersView'
import { ChannelsView } from './views/ChannelsView'
import { ClipEmpireView } from './views/ClipEmpireView'
import { QueueView } from './views/QueueView'
import { SettingsView } from './views/SettingsView'
import { SignInView } from './views/SignInView'
import { ShortView } from './views/ShortView'
import { TodayView } from './views/TodayView'

/** The current hash route, e.g. '/team' — the admin screen lives outside router.ts. */
function useHashPath(): string {
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return hash.replace(/^#/, '')
}

function BootScreen() {
  return (
    <div className="cf-blueprint flex min-h-full items-center justify-center bg-void">
      <div className="flex items-center gap-2.5 text-[12.5px] text-ink-3">
        <span className="h-2 w-2 animate-pulse rounded-full bg-signal" />
        Checking your session…
      </div>
    </div>
  )
}

/**
 * The gate: no session means no workspace. The store only mounts once the
 * account is known, so the persisted workspace is read from the right key.
 */
function Gate() {
  const { status } = useAuth()

  if (status === 'loading') return <BootScreen />
  if (status === 'unauthenticated') return <SignInView />
  return <Workspace />
}

function Workspace() {
  const { user } = useAuth()
  if (!user) return null

  // The store loads the workspace during its first render, so the account
  // namespace has to be set before the provider mounts.
  setPersistUserId(user.id)

  return (
    <StoreProvider>
      <ShellRoutes />
    </StoreProvider>
  )
}

function ShellRoutes() {
  const route = useRoute()
  const path = useHashPath()
  const isTeam = path === '/team' || path.startsWith('/team/')

  return (
    <AppShell>
      <ErrorBoundary>
        {isTeam ? <AdminUsersView /> : null}
        {!isTeam && route.name === 'today' ? <TodayView /> : null}
        {!isTeam && route.name === 'queue' ? <QueueView /> : null}
        {!isTeam && route.name === 'channels' ? <ChannelsView /> : null}
        {!isTeam && route.name === 'settings' ? <SettingsView /> : null}
        {!isTeam && route.name === 'clip-empire' ? <ClipEmpireView /> : null}
        {!isTeam && route.name === 'short' ? <ShortView shortId={route.shortId} /> : null}
      </ErrorBoundary>
    </AppShell>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  )
}
