import { AppShell } from './AppShell'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { useHostStore } from '../stores/hostStore'
import { useSessionStore } from '../stores/sessionStore'
import { ConnectionStatus } from './ConnectionStatus'
import { isDetachedWindow } from '../features/windows/windowRole'
import { useHostConnection } from './useHostConnection'
import { useSessionSave } from './useSessionSave'

const detached = isDetachedWindow()

export default function App() {
  const session = useSessionStore((state) => state.session)
  const connected = useHostStore((state) => state.connected)
  useHostConnection()
  useSessionSave()

  if (!session || !connected || (detached && session.workspaces.length === 0)) {
    return <ConnectionStatus />
  }

  return (
    <ErrorBoundary>
      <AppShell session={session} />
    </ErrorBoundary>
  )
}
