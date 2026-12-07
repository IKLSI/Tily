import { current, produce } from 'immer'
import type { TransferredTab } from '../bridge/windowMessages'
import { allTabs, emptySession, findWorkspaceOfTab, tabAt, type Session, type Tab } from '../model/session'
import { appendTab, removeTabAt } from './tabMutations'

export const findTabs = (session: Pick<Session, 'workspaces'>, tabIds: string[]): Tab[] => {
  const wanted = new Set(tabIds)
  return allTabs(session).filter((tab) => wanted.has(tab.id))
}

export const takeTabs = (draft: Session, tabIds: string[]): TransferredTab[] => {
  const taken: TransferredTab[] = []
  for (const tabId of tabIds) {
    const workspace = findWorkspaceOfTab(draft, tabId)
    if (!workspace) {
      continue
    }
    const index = workspace.tabs.findIndex((tab) => tab.id === tabId)
    taken.push({ workspaceId: workspace.id, workspaceName: workspace.name, tab: current(tabAt(workspace, index)) })
    removeTabAt(draft, workspace, index)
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
    appendTab(workspace, tab)
    draft.active = workspace.id
  }
}

export const sessionWithTabs = (tabs: TransferredTab[]): Session => produce(emptySession(), (draft) => insertTabs(draft, tabs))
