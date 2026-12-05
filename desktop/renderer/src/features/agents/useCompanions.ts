import { panesOf, tabNameFor, type Session } from '../../model/session'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { projectKey, useAppearanceStore } from '../../stores/appearanceStore'

const FALLBACK_TINT = 'var(--color-tily-green)'

const workspaceColorsByPane = new WeakMap<Session, Map<string, string | undefined>>()

const workspaceColorsOf = (session: Session): Map<string, string | undefined> => {
  let colors = workspaceColorsByPane.get(session)
  if (!colors) {
    colors = new Map()
    for (const workspace of session.workspaces) {
      for (const tab of workspace.tabs) {
        for (const pane of panesOf(tab.tree)) {
          colors.set(pane.id, workspace.color)
        }
      }
    }
    workspaceColorsByPane.set(session, colors)
  }
  return colors
}

export const useCompanionsEnabled = (): boolean => useHostStore((state) => state.settingsSnapshot?.settings.notifications.companions ?? false)

export const usePaneTint = (paneId: string, path: string): string => {
  const workspaceColor = useSessionStore((state) => (state.session ? workspaceColorsOf(state.session).get(paneId) : undefined))
  const projectColor = useAppearanceStore((state) => state.projects[projectKey(path)]?.color)
  return workspaceColor ?? projectColor ?? FALLBACK_TINT
}

const tabNameOfPane = (session: Session | null, paneId: string): string => {
  for (const workspace of session?.workspaces ?? []) {
    for (const tab of workspace.tabs) {
      const pane = panesOf(tab.tree).find((candidate) => candidate.id === paneId)
      if (pane) {
        return tabNameFor(tab, paneId, pane.path)
      }
    }
  }
  return ''
}

export const usePaneTabName = (paneId: string): string => useSessionStore((state) => tabNameOfPane(state.session, paneId))
