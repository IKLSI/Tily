import type { PointerEvent as ReactPointerEvent } from 'react'
import { panesOf } from '../../../model/session'
import { useSessionStore } from '../../../stores/sessionStore'
import { useUiStore, type PaneDropTarget, type TabDropTarget } from '../../../stores/uiStore'
import { mergeTabIntoPane } from '../../terminal/tabMerge'
import { trackPointerDrag } from '../../../components/pointerDrag'
import { nearestEdge, sameDropTarget, samePaneDropTarget } from './dropGeometry'

export { isDropTarget, sameDropTarget, samePaneDropTarget } from './dropGeometry'

const SPRING_DELAY_MS = 600
const PANE_SELECTOR = '[data-pane-id]'

export type MoveTabHandler = (tabId: string, workspaceId: string, beforeTabId?: string) => void

interface SpringFollower {
  follow: (x: number, y: number) => void
  stop: () => void
}

interface SpringTarget {
  key: string
  open: () => void
}

export const dropTargetAt = (x: number, y: number): TabDropTarget | null => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-workspace]')
  if (!element?.dataset.dropWorkspace) {
    return null
  }
  return { workspaceId: element.dataset.dropWorkspace, beforeTabId: element.dataset.dropTab }
}

const ownsPane = (tabId: string, paneId: string): boolean =>
  useSessionStore.getState().session?.workspaces.some((workspace) => workspace.tabs.some((tab) => tab.id === tabId && panesOf(tab.tree).some((pane) => pane.id === paneId))) ?? false

export const paneDropTargetFor = (x: number, y: number, isExcluded: (paneId: string) => boolean): PaneDropTarget | null => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>(PANE_SELECTOR)
  const paneId = element?.dataset.paneId
  if (!element || !paneId || isExcluded(paneId)) {
    return null
  }
  return { paneId, edge: nearestEdge(element.getBoundingClientRect(), x, y) }
}

const showTab = (tabId: string): void => {
  const { session, selectWorkspace, selectTab } = useSessionStore.getState()
  const workspace = session?.workspaces.find((candidate) => candidate.tabs.some((tab) => tab.id === tabId))
  if (workspace) {
    selectWorkspace(workspace.id)
    selectTab(tabId)
  }
}

const springTargetAt = (x: number, y: number, draggedTabId: string | undefined): SpringTarget | undefined => {
  const element = document.elementFromPoint(x, y)
  const tabId = element?.closest<HTMLElement>('[data-drop-tab]')?.dataset.dropTab
  if (tabId) {
    return tabId === draggedTabId ? undefined : { key: tabId, open: () => showTab(tabId) }
  }
  const workspaceId = element?.closest<HTMLElement>('[data-spring-workspace]')?.dataset.springWorkspace
  return workspaceId ? { key: workspaceId, open: () => useUiStore.getState().openSpringWorkspace(workspaceId) } : undefined
}

export const updateDropTargets = (x: number, y: number, isPaneExcluded: (paneId: string) => boolean, spring: SpringFollower): void => {
  const target = dropTargetAt(x, y)
  const paneTarget = target ? null : paneDropTargetFor(x, y, isPaneExcluded)
  const { tabDropTarget, paneDropTarget, setTabDropTarget, setPaneDropTarget } = useUiStore.getState()
  if (!sameDropTarget(tabDropTarget, target)) {
    setTabDropTarget(target)
  }
  if (!samePaneDropTarget(paneDropTarget, paneTarget)) {
    setPaneDropTarget(paneTarget)
  }
  spring.follow(x, y)
}

export const createSpringFollower = (draggedTabId: string | undefined): SpringFollower => {
  let springCandidate: string | undefined
  let springTimer: ReturnType<typeof setTimeout> | undefined
  return {
    follow: (x, y) => {
      const candidate = springTargetAt(x, y, draggedTabId)
      if (candidate?.key === springCandidate) {
        return
      }
      springCandidate = candidate?.key
      clearTimeout(springTimer)
      if (candidate) {
        springTimer = setTimeout(candidate.open, SPRING_DELAY_MS)
      }
    },
    stop: () => clearTimeout(springTimer),
  }
}

export const beginTabDrag = (event: ReactPointerEvent<HTMLElement>, tabId: string, onMove: MoveTabHandler): void => {
  const spring = createSpringFollower(tabId)
  trackPointerDrag(event, {
    start: () => useUiStore.getState().startDraggingTab(tabId),
    move: (x, y) => updateDropTargets(x, y, (paneId) => ownsPane(tabId, paneId), spring),
    end: (dropped) => {
      spring.stop()
      const { tabDropTarget, paneDropTarget, stopDraggingTab } = useUiStore.getState()
      stopDraggingTab()
      if (dropped && tabDropTarget) {
        onMove(tabId, tabDropTarget.workspaceId, tabDropTarget.beforeTabId)
      } else if (dropped && paneDropTarget) {
        mergeTabIntoPane(tabId, paneDropTarget.paneId, paneDropTarget.edge)
      }
    },
  })
}
