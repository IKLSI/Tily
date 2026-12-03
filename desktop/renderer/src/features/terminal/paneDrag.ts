import type { PointerEvent as ReactPointerEvent } from 'react'
import { trackPointerDrag } from '../../components/pointerDrag'
import { panesOf } from '../../model/session'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore } from '../../stores/uiStore'
import { beginTabDrag, createSpringFollower, dropTargetAt, paneDropTargetFor, samePaneDropTarget, sameDropTarget } from '../workspaces/components/tabDrag'
import { focusPane } from './terminalActions'

const TOO_DEEP_STATUS = 'Déplacement impossible : la disposition obtenue serait trop imbriquée.'

const moveTabOf = (tabId: string, workspaceId: string, beforeTabId?: string): void => useSessionStore.getState().moveTab(tabId, workspaceId, beforeTabId)

const dropPane = (paneId: string): void => {
  const { tabDropTarget, paneDropTarget, zoomedPaneId, clearPaneZoom } = useUiStore.getState()
  if (!tabDropTarget && !paneDropTarget) {
    return
  }
  const { movePaneToTabSlot, movePaneBesidePane } = useSessionStore.getState()
  const moved = tabDropTarget ? movePaneToTabSlot(paneId, tabDropTarget.workspaceId, tabDropTarget.beforeTabId) : paneDropTarget ? movePaneBesidePane(paneId, paneDropTarget.paneId, paneDropTarget.edge) : false
  if (!moved) {
    if (paneDropTarget) {
      useHostStore.getState().setStatus(TOO_DEEP_STATUS)
    }
    return
  }
  if (zoomedPaneId) {
    clearPaneZoom()
  }
  requestAnimationFrame(() => focusPane(paneId))
}

export const beginPaneDrag = (event: ReactPointerEvent<HTMLElement>, paneId: string): void => {
  const tab = useSessionStore.getState().session?.workspaces.flatMap((workspace) => workspace.tabs).find((candidate) => panesOf(candidate.tree).some((pane) => pane.id === paneId))
  if (!tab) {
    return
  }
  if (panesOf(tab.tree).length === 1) {
    beginTabDrag(event, tab.id, moveTabOf)
    return
  }
  const spring = createSpringFollower(undefined)
  trackPointerDrag(
    event,
    {
      start: () => useUiStore.getState().startDraggingPane(paneId),
      move: (x, y) => {
        const target = dropTargetAt(x, y)
        const paneTarget = target ? null : paneDropTargetFor(x, y, (candidate) => candidate === paneId)
        const { tabDropTarget, paneDropTarget, setTabDropTarget, setPaneDropTarget } = useUiStore.getState()
        if (!sameDropTarget(tabDropTarget, target)) {
          setTabDropTarget(target)
        }
        if (!samePaneDropTarget(paneDropTarget, paneTarget)) {
          setPaneDropTarget(paneTarget)
        }
        spring.follow(x, y)
      },
      end: (dropped) => {
        spring.stop()
        if (dropped) {
          dropPane(paneId)
        }
        useUiStore.getState().stopDraggingPane()
      },
    },
    { swallowClick: true },
  )
}
