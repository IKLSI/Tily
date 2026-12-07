import { pageName, type BrowserViewport } from '../model/browser'
import { findHolderOfPane, type Pane, type Session, type SplitAxis } from '../model/session'
import { splitLeaf, updatePane } from '../model/splitTree'

export const insertPaneBesideIn = (draft: Session, paneId: string, axis: SplitAxis, pane: Pane): void => {
  const holder = findHolderOfPane(draft, paneId)
  if (holder) {
    holder.tab.tree = splitLeaf(holder.tab.tree, paneId, axis, pane)
    holder.tab.active = pane.id
    holder.workspace.active = holder.tab.id
    draft.active = holder.workspace.id
  }
}

export const setBrowserPageIn = (draft: Session, paneId: string, url: string, title: string): void => {
  const holder = findHolderOfPane(draft, paneId)
  if (!holder) {
    return
  }
  const { tab, pane } = holder
  if (pane.url !== url) {
    tab.tree = updatePane(tab.tree, paneId, { url })
  }
  const name = pageName(url, title)
  if (!tab.manual && tab.active === paneId && tab.name !== name) {
    tab.name = name
  }
}

export const setPaneViewportIn = (draft: Session, paneId: string, viewport: BrowserViewport): void => {
  const holder = findHolderOfPane(draft, paneId)
  if (holder && holder.pane.viewport !== viewport) {
    holder.tab.tree = updatePane(holder.tab.tree, paneId, { viewport })
  }
}
