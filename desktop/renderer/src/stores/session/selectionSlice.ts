import { findHolderOfPane } from '../../model/session'
import { mutateSession, mutateWorkspace } from './helpers'
import type { SessionSlice, SelectionSlice } from './types'

export const createSelectionSlice: SessionSlice<SelectionSlice> = (set) => ({
  selectWorkspace: (workspaceId) =>
    set((state) => ({ session: mutateSession(state.session, (draft) => { draft.active = workspaceId }) })),

  selectTab: (tabId) =>
    set((state) => ({ session: mutateWorkspace(state.session, (workspace) => { workspace.active = tabId }) })),

  selectPane: (paneId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const holder = findHolderOfPane(draft, paneId)
        if (holder) {
          draft.active = holder.workspace.id
          holder.workspace.active = holder.tab.id
          holder.tab.active = paneId
        }
      }),
    })),
})
