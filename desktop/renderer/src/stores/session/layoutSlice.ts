import { clampGitGraph, clampWidth, EXPLORER_MAX, EXPLORER_MIN, RightPanelView, SIDEBAR_MAX, SIDEBAR_MIN } from '../../model/session'
import { mutateContent, mutateTab, rightPanelOpen } from './helpers'
import type { SessionSlice, LayoutSlice } from './types'

export const createLayoutSlice: SessionSlice<LayoutSlice> = (set, get) => ({
  toggleSidebar: () =>
    set((state) => ({ session: mutateContent(state.session, (draft) => { draft.sidebarCollapsed = !draft.sidebarCollapsed }) })),

  setSidebarWidth: (width) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => { draft.sidebar = clampWidth(width, SIDEBAR_MIN, SIDEBAR_MAX) }),
    })),

  toggleExplorer: () => {
    set((state) => ({ session: mutateTab(state.session, (tab) => { tab.explorer = !tab.explorer }) }))
    return rightPanelOpen(get().session)
  },

  togglePanelView: (view) => {
    set((state) => ({
      session: mutateTab(state.session, (tab) => {
        const shown = tab.explorer && (tab.panel ?? RightPanelView.Files) === view
        tab.explorer = !shown
        tab.panel = view
      }),
    }))
    return rightPanelOpen(get().session)
  },

  setPanelView: (view) =>
    set((state) => ({ session: mutateTab(state.session, (tab) => { tab.panel = view }) })),

  setExplorerWidth: (width) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => { draft.explorerWidth = clampWidth(width, EXPLORER_MIN, EXPLORER_MAX) }),
    })),

  setGitGraphLayout: (change) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => { Object.assign(draft.gitGraph, clampGitGraph({ ...draft.gitGraph, ...change })) }),
    })),
})
