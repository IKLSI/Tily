import { current } from 'immer'
import { findHolderOfPane, findWorkspace, findWorkspaceOfTab, firstPane, SPLIT_DEPTH_MAX, SplitAxis, tabNameFor, tabOfPane, type PaneEdge, type Session, type SplitNode, type Tab, type Workspace } from '../model/session'
import { insertBeside, pruneNode, splitDepth, splitLeaf } from '../model/splitTree'
import { insertTabAt, removeTabAt } from './tabMutations'

const keepRemaining = (source: Tab, paneId: string, remaining: SplitNode): void => {
  source.tree = remaining
  if (source.active === paneId) {
    const next = firstPane(remaining)
    source.active = next.id
    source.name = tabNameFor(source, next.id, next.path)
  }
}

export const movePaneOut = (draft: Session, paneId: string): void => {
  const holder = findHolderOfPane(draft, paneId)
  const remaining = holder ? pruneNode(holder.tab.tree, paneId) : null
  if (!holder || !remaining) {
    return
  }
  const { workspace, tab: source, pane } = holder
  const tab = tabOfPane(current(pane))
  keepRemaining(source, paneId, remaining)
  workspace.tabs.splice(workspace.tabs.indexOf(source) + 1, 0, tab)
  workspace.active = tab.id
  draft.active = workspace.id
}

export const movePaneInto = (draft: Session, paneId: string, targetTabId: string): void => {
  const workspace = findWorkspaceOfTab(draft, targetTabId)
  const holder = findHolderOfPane(draft, paneId)
  const target = workspace?.tabs.find((tab) => tab.id === targetTabId)
  const remaining = holder ? pruneNode(holder.tab.tree, paneId) : null
  if (!workspace || !holder || !target || holder.tab.id === target.id || (!remaining && holder.workspace.tabs.length === 1)) {
    return
  }
  const { workspace: sourceWorkspace, tab: source, pane } = holder
  const moved = current(pane)
  if (remaining) {
    keepRemaining(source, paneId, remaining)
  } else {
    removeTabAt(draft, sourceWorkspace, sourceWorkspace.tabs.indexOf(source))
  }
  target.tree = splitLeaf(target.tree, target.active, SplitAxis.Horizontal, moved)
  target.active = moved.id
  workspace.active = target.id
  draft.active = workspace.id
}

const removeMergedTab = (draft: Session, workspace: Workspace, tabId: string, destination: Workspace): void =>
  removeTabAt(draft, workspace, workspace.tabs.findIndex((tab) => tab.id === tabId), destination)

export const movePaneBeside = (draft: Session, paneId: string, targetPaneId: string, edge: PaneEdge): boolean => {
  const source = findHolderOfPane(draft, paneId)
  const target = findHolderOfPane(draft, targetPaneId)
  if (!source || !target || paneId === targetPaneId) {
    return false
  }
  const { pane } = source
  const remaining = pruneNode(source.tab.tree, paneId)
  const sameTab = source.tab.id === target.tab.id
  if (sameTab && !remaining) {
    return false
  }
  const moved = current(pane)
  const base = sameTab ? remaining : target.tab.tree
  const tree = base ? insertBeside(base, targetPaneId, edge, { pane: moved }) : null
  if (!tree || splitDepth(tree) > SPLIT_DEPTH_MAX) {
    return false
  }
  if (!sameTab) {
    if (remaining) {
      keepRemaining(source.tab, paneId, remaining)
    } else {
      removeMergedTab(draft, source.workspace, source.tab.id, target.workspace)
    }
  }
  target.tab.tree = tree
  target.tab.active = moved.id
  target.workspace.active = target.tab.id
  draft.active = target.workspace.id
  return true
}

export const movePaneToTabAt = (draft: Session, paneId: string, workspaceId: string, beforeTabId?: string): boolean => {
  const source = findHolderOfPane(draft, paneId)
  const workspace = findWorkspace(draft, workspaceId)
  const remaining = source ? pruneNode(source.tab.tree, paneId) : null
  if (!source || !workspace || !remaining || beforeTabId === source.tab.id) {
    return false
  }
  const tab = tabOfPane(current(source.pane))
  keepRemaining(source.tab, paneId, remaining)
  insertTabAt(workspace, tab, beforeTabId)
  draft.active = workspace.id
  return true
}

export const moveTabInto = (draft: Session, tabId: string, paneId: string, edge: PaneEdge): void => {
  const sourceWorkspace = findWorkspaceOfTab(draft, tabId)
  const source = sourceWorkspace?.tabs.find((tab) => tab.id === tabId)
  const holder = findHolderOfPane(draft, paneId)
  if (!sourceWorkspace || !source || !holder || source.id === holder.tab.id) {
    return
  }
  const { workspace, tab: target } = holder
  const moved = current(source)
  const tree = insertBeside(target.tree, paneId, edge, moved.tree)
  if (splitDepth(tree) > SPLIT_DEPTH_MAX) {
    return
  }
  removeMergedTab(draft, sourceWorkspace, tabId, workspace)
  target.tree = tree
  target.active = moved.active
  workspace.active = target.id
  draft.active = workspace.id
}
