import { current, produce } from 'immer'
import type { TransferredTab } from '../bridge/windowMessages'
import { emptySession, tabAt, type Session, type Tab, type Workspace } from '../model/session'

export const findTabWorkspace = (session: Pick<Session, 'workspaces'>, tabId: string): Workspace | undefined =>
  session.workspaces.find((workspace) => workspace.tabs.some((tab) => tab.id === tabId))

export const findTabs = (session: Pick<Session, 'workspaces'>, tabIds: string[]): Tab[] => {
  const wanted = new Set(tabIds)
  return session.workspaces.flatMap((workspace) => workspace.tabs).filter((tab) => wanted.has(tab.id))
}

export const takeTabs = (draft: Session, tabIds: string[]): TransferredTab[] => {
  const taken: TransferredTab[] = []
  for (const tabId of tabIds) {
    const workspace = findTabWorkspace(draft, tabId)
    if (!workspace) {
      continue
    }
    const index = workspace.tabs.findIndex((tab) => tab.id === tabId)
    const tab = current(tabAt(workspace, index))
    workspace.tabs.splice(index, 1)
    taken.push({ workspaceId: workspace.id, workspaceName: workspace.name, tab })
    if (workspace.tabs.length === 0) {
      draft.workspaces = draft.workspaces.filter((candidate) => candidate.id !== workspace.id)
      if (draft.active === workspace.id) {
        draft.active = draft.workspaces[0]?.id ?? ''
      }
    } else if (workspace.active === tabId) {
      workspace.active = tabAt(workspace, Math.min(index, workspace.tabs.length - 1)).id
    }
  }
  return taken
}

export const insertTabs = (draft: Session, tabs: TransferredTab[]): void => {
  for (const { workspaceId, workspaceName, tab } of tabs) {
    let workspace = draft.workspaces.find((candidate) => candidate.id === workspaceId)
    if (!workspace) {
      workspace = { id: workspaceId, name: workspaceName, tabs: [], active: tab.id, expanded: true }
      draft.workspaces.push(workspace)
    }
    workspace.tabs.push(tab)
    workspace.active = tab.id
    draft.active = workspace.id
  }
}

export const sessionWithTabs = (tabs: TransferredTab[]): Session => produce(emptySession(), (draft) => insertTabs(draft, tabs))
