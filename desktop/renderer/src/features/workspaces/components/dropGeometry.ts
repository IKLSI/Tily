import { PaneEdge } from '../../../model/session'
import type { PaneDropTarget, TabDropTarget } from '../../../stores/uiStore'

export const nearestEdge = (rect: DOMRect, x: number, y: number): PaneEdge => {
  const distances: [PaneEdge, number][] = [
    [PaneEdge.Left, (x - rect.left) / rect.width],
    [PaneEdge.Right, (rect.right - x) / rect.width],
    [PaneEdge.Top, (y - rect.top) / rect.height],
    [PaneEdge.Bottom, (rect.bottom - y) / rect.height],
  ]
  return distances.reduce((nearest, candidate) => (candidate[1] < nearest[1] ? candidate : nearest))[0]
}

export const isDropTarget = (target: TabDropTarget | null, workspaceId: string, beforeTabId?: string): boolean =>
  target !== null && target.workspaceId === workspaceId && target.beforeTabId === beforeTabId

export const samePaneDropTarget = (left: PaneDropTarget | null, right: PaneDropTarget | null): boolean =>
  left === right || (left !== null && right !== null && left.paneId === right.paneId && left.edge === right.edge)

export const sameDropTarget = (left: TabDropTarget | null, right: TabDropTarget | null): boolean =>
  left === right || (left !== null && right !== null && isDropTarget(left, right.workspaceId, right.beforeTabId))
