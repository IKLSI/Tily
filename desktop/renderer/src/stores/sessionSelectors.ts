import { activePane, activeTab, activeWorkspace, DEFAULT_SHELL, findPane, type Pane, type Tab, type Workspace } from '../model/session'
import { useSessionStore } from './sessionStore'

export const currentWorkspace = (): Workspace | undefined => {
  const { session } = useSessionStore.getState()
  return session ? activeWorkspace(session) : undefined
}

export const currentTab = (): Tab | undefined => {
  const workspace = currentWorkspace()
  return workspace ? activeTab(workspace) : undefined
}

export const currentPane = (paneId: string): Pane | undefined => {
  const { session } = useSessionStore.getState()
  return session ? findPane(session, paneId) : undefined
}

export const currentShell = (): string => {
  const tab = currentTab()
  return tab ? activePane(tab).shell : DEFAULT_SHELL
}
