import { current } from 'immer'
import { activePane, activeTab, CLOSED_TABS_MAX, cloneTabWithNewIds, createTab, disownTab, findTab, findWorkspace, findWorkspaceOfTab, paneName, tabAt, tabOfPane } from '../../model/session'
import { appendTab, insertTabAt, removeTabAt, shiftTabIn } from '../tabMutations'
import { moveTabInto } from '../paneMoves'
import { findGroup } from '../../model/workspaceGroups'
import { applyIfChanged, closedTabOf, mutateContent, mutateSession, mutateWorkspace } from './helpers'
import type { SessionSlice, TabSlice } from './types'

export const createTabSlice: SessionSlice<TabSlice> = (set, get) => ({
  newTab: (shell) =>
    set((state) => ({
      session: mutateWorkspace(state.session, (workspace) => {
        appendTab(workspace, createTab(activePane(activeTab(workspace)).path, shell))
      }),
    })),

  newTabAt: (path, shell) =>
    set((state) => ({
      session: mutateWorkspace(state.session, (workspace) => {
        appendTab(workspace, createTab(path, shell))
      }),
    })),

  renameTab: (tabId, name) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const tab = findTab(draft, tabId)
        const trimmed = name.trim()
        if (tab && trimmed.length > 0) {
          tab.name = trimmed
          tab.manual = true
        }
      }),
    })),

  resetTabName: (tabId) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const tab = findTab(draft, tabId)
        if (tab) {
          tab.manual = false
          tab.name = paneName(activePane(tab)) || tab.name
        }
      }),
    })),

  setTabColor: (tabId, color) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const tab = findTab(draft, tabId)
        if (tab) {
          tab.color = color
        }
      }),
    })),

  mergeTabIntoPane: (tabId, paneId, edge) => applyIfChanged(get, set, (draft) => moveTabInto(draft, tabId, paneId, edge)),

  moveTab: (tabId, targetWorkspaceId, beforeTabId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const source = findWorkspaceOfTab(draft, tabId)
        const target = findWorkspace(draft, targetWorkspaceId)
        if (!source || !target || tabId === beforeTabId) {
          return
        }
        const sourceIndex = source.tabs.findIndex((candidate) => candidate.id === tabId)
        const tab = tabAt(source, sourceIndex)
        if (source === target) {
          source.tabs.splice(sourceIndex, 1)
        } else {
          removeTabAt(draft, source, sourceIndex, target)
        }
        insertTabAt(target, tab, beforeTabId)
        draft.active = target.id
      }),
    })),

  moveActiveTab: (offset) =>
    set((state) => ({
      session: mutateWorkspace(state.session, (workspace) => shiftTabIn(workspace, workspace.tabs.findIndex((tab) => tab.id === workspace.active), offset)),
    })),

  shiftTab: (tabId, offset) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const workspace = findWorkspaceOfTab(draft, tabId)
        if (workspace) {
          shiftTabIn(workspace, workspace.tabs.findIndex((tab) => tab.id === tabId), offset)
        }
      }),
    })),

  duplicateTab: (tabId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const workspace = findWorkspaceOfTab(draft, tabId)
        const index = workspace ? workspace.tabs.findIndex((tab) => tab.id === tabId) : -1
        if (!workspace || index < 0) {
          return
        }
        const { tab } = cloneTabWithNewIds(disownTab(current(tabAt(workspace, index))))
        workspace.tabs.splice(index + 1, 0, tab)
        workspace.active = tab.id
        draft.active = workspace.id
      }),
    })),

  selectAdjacentTab: (offset) =>
    set((state) => ({
      session: mutateWorkspace(state.session, (workspace) => {
        const count = workspace.tabs.length
        const index = Math.max(0, workspace.tabs.findIndex((tab) => tab.id === workspace.active))
        workspace.active = tabAt(workspace, (((index + offset) % count) + count) % count).id
      }),
    })),

  closeTab: (tabId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const workspace = findWorkspaceOfTab(draft, tabId)
        if (!workspace) {
          return
        }
        const index = workspace.tabs.findIndex((tab) => tab.id === tabId)
        draft.closed = [...draft.closed, closedTabOf(draft, workspace, tabAt(workspace, index), index, workspace.tabs.length === 1)].slice(-CLOSED_TABS_MAX)
        removeTabAt(draft, workspace, index)
      }),
    })),

  restoreTab: (position) => {
    const closed = get().session?.closed ?? []
    const index = position ?? closed.length - 1
    const entry = closed[index]
    if (!entry) {
      return null
    }
    const { tab, paneIds } = cloneTabWithNewIds(entry.tab)
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        draft.closed = draft.closed.filter((_, candidate) => candidate !== index)
        let workspace = findWorkspace(draft, entry.workspaceId)
        if (!workspace) {
          workspace = { id: entry.workspaceId, name: entry.workspaceName, tabs: [], active: tab.id, expanded: true }
          if (entry.workspaceGroup) {
            if (!findGroup(draft, entry.workspaceGroup.id)) {
              draft.groups.push({ ...entry.workspaceGroup })
            }
            workspace.group = entry.workspaceGroup.id
          }
          draft.workspaces.push(workspace)
        }
        if (entry.workspaceNote && !workspace.note) {
          workspace.note = entry.workspaceNote
        }
        workspace.tabs.splice(Math.min(entry.index, workspace.tabs.length), 0, tab)
        workspace.active = tab.id
        draft.active = workspace.id
      }),
    }))
    return { tab, paneIds }
  },

  newTabWithPane: (pane) =>
    set((state) => ({
      session: mutateWorkspace(state.session, (workspace) => {
        appendTab(workspace, tabOfPane(pane))
      }),
    })),
})
