import type { PointerEvent as ReactPointerEvent } from 'react'
import { useUiStore, type WorkspaceDropTarget } from '../../../stores/uiStore'
import { trackPointerDrag } from '../../../components/pointerDrag'

const LIST_SELECTOR = '[data-workspace-list]'
const SLOT_SELECTOR = '[data-workspace-slot], [data-group-slot]'
const HALF = 2

type MoveWorkspaceHandler = (workspaceId: string, beforeWorkspaceId: string | undefined, groupId: string | undefined) => void
type MoveGroupHandler = (groupId: string, beforeWorkspaceId?: string) => void

const orUndefined = (value: string | undefined): string | undefined => (value ? value : undefined)

const dropTargetAt = (x: number, y: number): WorkspaceDropTarget | null => {
  const list = document.elementFromPoint(x, y)?.closest<HTMLElement>(LIST_SELECTOR)
  if (!list) {
    return null
  }
  for (const slot of list.querySelectorAll<HTMLElement>(SLOT_SELECTOR)) {
    const { top, height } = slot.getBoundingClientRect()
    const data = slot.dataset
    if (y < top + height / HALF) {
      return data.groupSlot !== undefined ? { beforeWorkspaceId: orUndefined(data.groupFirst) } : { beforeWorkspaceId: data.workspaceSlot, groupId: orUndefined(data.workspaceGroup) }
    }
    if (data.groupSlot !== undefined && y < top + height) {
      return data.groupCollapsed !== undefined ? { beforeWorkspaceId: orUndefined(data.groupAfter), groupId: data.groupSlot } : { beforeWorkspaceId: orUndefined(data.groupFirst), groupId: data.groupSlot }
    }
    if (data.groupEndBefore !== undefined && y < top + height) {
      return { beforeWorkspaceId: orUndefined(data.groupEndBefore), groupId: orUndefined(data.workspaceGroup) }
    }
  }
  return {}
}

const sameDropTarget = (left: WorkspaceDropTarget | null, right: WorkspaceDropTarget | null): boolean =>
  left === right || (left !== null && right !== null && left.beforeWorkspaceId === right.beforeWorkspaceId && left.groupId === right.groupId)

export const isWorkspaceDropTarget = (target: WorkspaceDropTarget | null, beforeWorkspaceId?: string, groupId?: string): boolean =>
  target !== null && target.beforeWorkspaceId === beforeWorkspaceId && target.groupId === groupId

export const beginWorkspaceDrag = (event: ReactPointerEvent<HTMLElement>, workspaceId: string, onMove: MoveWorkspaceHandler): void =>
  trackPointerDrag(
    event,
    {
      start: () => useUiStore.getState().startDraggingWorkspace(workspaceId),
      move: (x, y) => {
        const target = dropTargetAt(x, y)
        const { workspaceDropTarget, setWorkspaceDropTarget } = useUiStore.getState()
        if (!sameDropTarget(workspaceDropTarget, target)) {
          setWorkspaceDropTarget(target)
        }
      },
      end: (dropped) => {
        const { workspaceDropTarget, stopDraggingWorkspace } = useUiStore.getState()
        stopDraggingWorkspace()
        if (dropped && workspaceDropTarget) {
          onMove(workspaceId, workspaceDropTarget.beforeWorkspaceId, workspaceDropTarget.groupId)
        }
      },
    },
    { swallowClick: true },
  )

export const beginGroupDrag = (event: ReactPointerEvent<HTMLElement>, groupId: string, onMove: MoveGroupHandler): void =>
  trackPointerDrag(
    event,
    {
      start: () => useUiStore.getState().startDraggingGroup(groupId),
      move: (x, y) => {
        const target = dropTargetAt(x, y)
        const { workspaceDropTarget, setWorkspaceDropTarget } = useUiStore.getState()
        if (!sameDropTarget(workspaceDropTarget, target)) {
          setWorkspaceDropTarget(target)
        }
      },
      end: (dropped) => {
        const { workspaceDropTarget, stopDraggingWorkspace } = useUiStore.getState()
        stopDraggingWorkspace()
        if (dropped && workspaceDropTarget) {
          onMove(groupId, workspaceDropTarget.beforeWorkspaceId)
        }
      },
    },
    { swallowClick: true },
  )
