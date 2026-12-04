import { useEffect, useState } from 'react'
import { panesOf } from '../../model/session'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { projectKey, useAppearanceStore } from '../../stores/appearanceStore'

const CLOCK_INTERVAL_MS = 10_000
const FALLBACK_TINT = 'var(--color-tily-green)'

export const useCompanionsEnabled = (): boolean => useHostStore((state) => state.settingsSnapshot?.settings.notifications.companions ?? false)

export const useCompanionSubagents = (): boolean => useHostStore((state) => state.settingsSnapshot?.settings.notifications.companionSubagents ?? true)

export const usePaneTint = (paneId: string, path: string): string => {
  const workspaceColor = useSessionStore((state) => state.session?.workspaces.find((workspace) => workspace.tabs.some((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId)))?.color)
  const projectColor = useAppearanceStore((state) => state.projects[projectKey(path)]?.color)
  return workspaceColor ?? projectColor ?? FALLBACK_TINT
}

export const useClock = (): number => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), CLOCK_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [])
  return now
}
