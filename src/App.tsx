import { AppShell } from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { StoreProvider } from './lib/store'
import { useRoute } from './lib/router'
import { ChannelsView } from './views/ChannelsView'
import { ClipEmpireView } from './views/ClipEmpireView'
import { QueueView } from './views/QueueView'
import { SettingsView } from './views/SettingsView'
import { ShortView } from './views/ShortView'
import { TodayView } from './views/TodayView'

function Routes() {
  const route = useRoute()

  return (
    <AppShell>
      <ErrorBoundary>
        {route.name === 'today' ? <TodayView /> : null}
        {route.name === 'queue' ? <QueueView /> : null}
        {route.name === 'channels' ? <ChannelsView /> : null}
        {route.name === 'settings' ? <SettingsView /> : null}
        {route.name === 'clip-empire' ? <ClipEmpireView /> : null}
        {route.name === 'short' ? <ShortView shortId={route.shortId} /> : null}
      </ErrorBoundary>
    </AppShell>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Routes />
    </StoreProvider>
  )
}
