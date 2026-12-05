import type { PointerEvent as ReactPointerEvent } from 'react'
import { groupLandingId } from '../../../model/workspaceGroups'
import { useSessionStore } from '../../../stores/sessionStore'
import { useUiStore, type WorkspaceDropTarget } from '../../../stores/uiStore'
import { trackPointerDrag } from '../../../components/pointerDrag'

const LIST_SELECTOR = '[data-workspace-list]'
const SLOT_SELECTOR = '[data-workspace-slot], [data-group-slot]'
const HALF = 2

type MoveWorkspaceHandler = (workspaceId: string, beforeWorkspaceId: string | undefined, groupId: string | undefined) => void
type MoveGroupHandler = (groupId: string, beforeWorkspaceId?: string) => void

const dropTargetAt = (x: number, y: number): WorkspaceDropTarget | null => {
  const list = document.elementFromPoint(x, y)?.closest<HTMLElement>(LIST_SELECTOR)
  if (!list) {
    return null
  }
  for (const slot of list.querySelectorAll<HTMLElement>(SLOT_SELECTOR)) {
    const { top, height } = slot.getBoundingClientRect()
    const data = slot.dataset
    if (y < top + height / HALF) {
      return data.groupSlot !== undefined ? { beforeWorkspaceId: data.groupFirst } : { beforeWorkspaceId: data.workspaceSlot, groupId: data.workspaceGroup }
    }
    if (data.groupSlot !== undefined && y < top + height) {
      return data.groupCollapsed !== undefined ? { beforeWorkspaceId: data.groupAfter, groupId: data.groupSlot } : { beforeWorkspaceId: data.groupFirst, groupId: data.groupSlot }
    }
    if (data.groupEnd !== undefined && y < top + height) {
      return { beforeWorkspaceId: data.groupEndBefore, groupId: data.workspaceGroup }
    }
  }
  return {}
}

const sameDropTarget = (left: WorkspaceDropTarget | null, right: WorkspaceDropTarget | null): boolean =>
  left === right || (left !== null && right !== null && left.beforeWorkspaceId === right.beforeWorkspaceId && left.groupId === right.groupId)

export const isWorkspaceDropTarget = (target: WorkspaceDropTarget | null, beforeWorkspaceId?: string, groupId?: string): boolean =>
  target !== null && target.beforeWorkspaceId === beforeWorkspaceId && target.groupId === groupId

const beginDrag = (event: ReactPointerEvent<HTMLElement>, start: () => void, aim: (target: WorkspaceDropTarget) => WorkspaceDropTarget, commit: (target: WorkspaceDropTarget) => void): void =>
  trackPointerDrag(
    event,
    {
      start,
      move: (x, y) => {
        const hovered = dropTargetAt(x, y)
        const target = hovered && aim(hovered)
        const { workspaceDropTarget, setWorkspaceDropTarget } = useUiStore.getState()
        if (!sameDropTarget(workspaceDropTarget, target)) {
          setWorkspaceDropTarget(target)
        }
      },
      end: (dropped) => {
        const { workspaceDropTarget, stopDraggingWorkspace } = useUiStore.getState()
        stopDraggingWorkspace()
        if (dropped && workspaceDropTarget) {
          commit(workspaceDropTarget)
        }
      },
    },
    { swallowClick: true },
  )

const keepTarget = (target: WorkspaceDropTarget): WorkspaceDropTarget => target

const beforeGroupTarget = (target: WorkspaceDropTarget): WorkspaceDropTarget => {
  const session = useSessionStore.getState().session
  return { beforeWorkspaceId: session ? groupLandingId(session, target.beforeWorkspaceId) : target.beforeWorkspaceId }
}

export const beginWorkspaceDrag = (event: ReactPointerEvent<HTMLElement>, workspaceId: string, onMove: MoveWorkspaceHandler): void =>
  beginDrag(event, () => useUiStore.getState().startDraggingWorkspace(workspaceId), keepTarget, (target) => onMove(workspaceId, target.beforeWorkspaceId, target.groupId))

export const beginGroupDrag = (event: ReactPointerEvent<HTMLElement>, groupId: string, onMove: MoveGroupHandler): void =>
  beginDrag(event, () => useUiStore.getState().startDraggingGroup(groupId), beforeGroupTarget, (target) => onMove(groupId, target.beforeWorkspaceId))
