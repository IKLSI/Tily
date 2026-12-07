import { insertPaneBesideIn, setBrowserPageIn, setPaneViewportIn } from '../browserPanes'
import { movePaneBeside, movePaneInto, movePaneOut, movePaneToTabAt } from '../paneMoves'
import { activePane, createPane, findHolderOfPane, findTab, firstPane, isLeaf, tabNameFor } from '../../model/session'
import { pruneNode, setRatioAt, equalizeNode, swapPanes, splitLeaf, updatePane } from '../../model/splitTree'
import { applyIfChanged, mutateContent, mutateSession, mutateTab, pathChanges } from './helpers'
import type { SessionSlice, PaneSlice } from './types'

export const createPaneSlice: SessionSlice<PaneSlice> = (set, get) => ({
  splitPane: (axis) =>
    set((state) => ({
      session: mutateTab(state.session, (tab) => {
        const current = activePane(tab)
        const fresh = createPane(current.path, current.shell)
        tab.tree = splitLeaf(tab.tree, current.id, axis, fresh)
        tab.active = fresh.id
      }),
    })),

  insertPaneBeside: (paneId, axis, pane) => set((state) => ({ session: mutateSession(state.session, (draft) => insertPaneBesideIn(draft, paneId, axis, pane)) })),

  setBrowserPage: (paneId, url, title) => set((state) => ({ session: mutateContent(state.session, (draft) => setBrowserPageIn(draft, paneId, url, title)) })),

  setPaneViewport: (paneId, viewport) => set((state) => ({ session: mutateContent(state.session, (draft) => setPaneViewportIn(draft, paneId, viewport)) })),

  setSplitRatio: (tabId, path, ratio) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const tab = findTab(draft, tabId)
        if (tab) {
          tab.tree = setRatioAt(tab.tree, path, ratio)
        }
      }),
    })),

  equalizeSplits: (tabId) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const tab = findTab(draft, tabId)
        if (tab) {
          tab.tree = equalizeNode(tab.tree)
        }
      }),
    })),

  swapActivePane: (targetPaneId) =>
    set((state) => ({
      session: mutateTab(state.session, (tab) => {
        tab.tree = swapPanes(tab.tree, tab.active, targetPaneId)
      }),
    })),

  movePaneToNewTab: (paneId) => set((state) => ({ session: mutateSession(state.session, (draft) => movePaneOut(draft, paneId)) })),

  movePaneBesidePane: (paneId, targetPaneId, edge) => applyIfChanged(get, set, (draft) => {
    movePaneBeside(draft, paneId, targetPaneId, edge)
  }),

  movePaneToTabSlot: (paneId, workspaceId, beforeTabId) => applyIfChanged(get, set, (draft) => {
    movePaneToTabAt(draft, paneId, workspaceId, beforeTabId)
  }),

  movePaneToTab: (paneId, targetTabId) => set((state) => ({ session: mutateSession(state.session, (draft) => movePaneInto(draft, paneId, targetTabId)) })),

  closePane: (paneId) => {
    const session = get().session
    if (!session) {
      return
    }
    const holder = findHolderOfPane(session, paneId)
    if (!holder) {
      return
    }
    if (isLeaf(holder.tab.tree)) {
      get().closeTab(holder.tab.id)
      return
    }
    set({
      session: mutateSession(session, (draft) => {
        const tab = findTab(draft, holder.tab.id)
        if (!tab) {
          return
        }
        tab.tree = pruneNode(tab.tree, paneId) ?? tab.tree
        if (tab.active === paneId) {
          tab.active = firstPane(tab.tree).id
        }
      }),
    })
  },

  setPaneShell: (paneId, shell) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        for (const workspace of draft.workspaces) {
          for (const tab of workspace.tabs) {
            tab.tree = updatePane(tab.tree, paneId, { shell })
          }
        }
      }),
    })),

  setPanePath: (paneId, path) =>
    set((state) =>
      pathChanges(state.session, paneId, path)
        ? {
            session: mutateContent(state.session, (draft) => {
              for (const workspace of draft.workspaces) {
                for (const tab of workspace.tabs) {
                  tab.tree = updatePane(tab.tree, paneId, { path })
                  tab.name = tabNameFor(tab, paneId, path)
                }
              }
            }),
          }
        : state,
    ),
})
