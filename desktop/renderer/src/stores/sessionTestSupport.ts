import { createTab, createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, SIDEBAR_DEFAULT, type Session, type Workspace, type WorkspaceGroup } from '../model/session'
import { useSessionStore } from './sessionStore'

export const sessionOf = (workspaces: Workspace[]): Session => ({
  version: 1,
  workspaces,
  groups: [],
  active: workspaces[0]?.id ?? '',
  sidebar: SIDEBAR_DEFAULT,
  sidebarCollapsed: false,
  explorerWidth: EXPLORER_DEFAULT,
  gitGraph: DEFAULT_GIT_GRAPH,
  closed: [],
  favorites: [],
})

export const workspaceWithTabs = (name: string, tabCount: number): Workspace => {
  const workspace = createWorkspace(name, '/tmp/projet', 'zsh')
  for (let index = 1; index < tabCount; index++) {
    workspace.tabs.push(createTab(`/tmp/projet-${index}`, 'zsh'))
  }
  return workspace
}

export const loaded = (workspaces: Workspace[], groups: WorkspaceGroup[] = []): void => useSessionStore.getState().load({ ...sessionOf(workspaces), groups })

export const session = (): Session => {
  const current = useSessionStore.getState().session
  if (!current) {
    throw new Error('Session absente')
  }
  return current
}
