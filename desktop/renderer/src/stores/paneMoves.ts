import { current } from 'immer'
import { firstPane, insertBeside, mergedNote, panesOf, pruneNode, splitDepth, splitLeaf, SPLIT_DEPTH_MAX, SplitAxis, tabAt, tabNameFor, tabOfPane, type PaneEdge, type Session, type SplitNode, type Tab, type Workspace } from '../model/session'

const keepRemaining = (source: Tab, paneId: string, remaining: SplitNode): void => {
  source.tree = remaining
  if (source.active === paneId) {
    const next = firstPane(remaining)
    source.active = next.id
    source.name = tabNameFor(source, next.id, next.path)
  }
}

export const movePaneOut = (draft: Session, paneId: string): void => {
  const workspace = draft.workspaces.find((candidate) => candidate.tabs.some((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId)))
  const index = workspace ? workspace.tabs.findIndex((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId)) : -1
  const source = workspace?.tabs[index]
  const remaining = source ? pruneNode(source.tree, paneId) : null
  const pane = source ? panesOf(source.tree).find((candidate) => candidate.id === paneId) : undefined
  if (!workspace || !source || !remaining || !pane) {
    return
  }
  const tab = tabOfPane(current(pane))
  keepRemaining(source, paneId, remaining)
  workspace.tabs.splice(index + 1, 0, tab)
  workspace.active = tab.id
  draft.active = workspace.id
}

export const movePaneInto = (draft: Session, paneId: string, targetTabId: string): void => {
  const workspace = draft.workspaces.find((candidate) => candidate.tabs.some((tab) => tab.id === targetTabId))
  const sourceWorkspace = draft.workspaces.find((candidate) => candidate.tabs.some((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId)))
  const source = sourceWorkspace?.tabs.find((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId))
  const target = workspace?.tabs.find((tab) => tab.id === targetTabId)
  const pane = source ? panesOf(source.tree).find((candidate) => candidate.id === paneId) : undefined
  const remaining = source ? pruneNode(source.tree, paneId) : null
  if (!workspace || !sourceWorkspace || !source || !target || !pane || source.id === target.id || (!remaining && sourceWorkspace.tabs.length === 1)) {
    return
  }
  const moved = current(pane)
  if (remaining) {
    keepRemaining(source, paneId, remaining)
  } else {
    const index = sourceWorkspace.tabs.findIndex((tab) => tab.id === source.id)
    sourceWorkspace.tabs = sourceWorkspace.tabs.filter((tab) => tab.id !== source.id)
    if (sourceWorkspace.active === source.id) {
      sourceWorkspace.active = tabAt(sourceWorkspace, Math.min(index, sourceWorkspace.tabs.length - 1)).id
    }
  }
  target.tree = splitLeaf(target.tree, target.active, SplitAxis.Horizontal, moved)
  target.active = moved.id
  workspace.active = target.id
  draft.active = workspace.id
}

const removeMergedTab = (draft: Session, workspace: Workspace, tabId: string, destination: Workspace): void => {
  const index = workspace.tabs.findIndex((tab) => tab.id === tabId)
  workspace.tabs.splice(index, 1)
  if (workspace.tabs.length === 0) {
    if (workspace.note) {
      destination.note = mergedNote(destination.note, workspace.name, workspace.note)
    }
    draft.workspaces = draft.workspaces.filter((candidate) => candidate !== workspace)
  } else if (workspace.active === tabId) {
    workspace.active = tabAt(workspace, Math.min(index, workspace.tabs.length - 1)).id
  }
}

const holderOf = (draft: Session, paneId: string): { workspace: Workspace; tab: Tab } | undefined => {
  for (const workspace of draft.workspaces) {
    const tab = workspace.tabs.find((candidate) => panesOf(candidate.tree).some((pane) => pane.id === paneId))
    if (tab) {
      return { workspace, tab }
    }
  }
  return undefined
}

export const movePaneBeside = (draft: Session, paneId: string, targetPaneId: string, edge: PaneEdge): boolean => {
  const source = holderOf(draft, paneId)
  const target = holderOf(draft, targetPaneId)
  const pane = source ? panesOf(source.tab.tree).find((candidate) => candidate.id === paneId) : undefined
  if (!source || !target || !pane || paneId === targetPaneId) {
    return false
  }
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
  const source = holderOf(draft, paneId)
  const workspace = draft.workspaces.find((candidate) => candidate.id === workspaceId)
  const pane = source ? panesOf(source.tab.tree).find((candidate) => candidate.id === paneId) : undefined
  const remaining = source ? pruneNode(source.tab.tree, paneId) : null
  if (!source || !workspace || !pane || !remaining || beforeTabId === source.tab.id) {
    return false
  }
  const tab = tabOfPane(current(pane))
  keepRemaining(source.tab, paneId, remaining)
  const index = beforeTabId ? workspace.tabs.findIndex((candidate) => candidate.id === beforeTabId) : -1
  workspace.tabs.splice(index < 0 ? workspace.tabs.length : index, 0, tab)
  workspace.active = tab.id
  draft.active = workspace.id
  return true
}

export const moveTabInto = (draft: Session, tabId: string, paneId: string, edge: PaneEdge): void => {
  const sourceWorkspace = draft.workspaces.find((candidate) => candidate.tabs.some((tab) => tab.id === tabId))
  const source = sourceWorkspace?.tabs.find((tab) => tab.id === tabId)
  const workspace = draft.workspaces.find((candidate) => candidate.tabs.some((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId)))
  const target = workspace?.tabs.find((tab) => panesOf(tab.tree).some((pane) => pane.id === paneId))
  if (!sourceWorkspace || !source || !workspace || !target || source.id === target.id) {
    return
  }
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
