import { MAX_GROUPS, newId, type Session, type WorkspaceGroup } from '../../model/session'
import { findGroup, groupBounds, groupLandingId, groupMembers, nextGroupName } from '../../model/workspaceGroups'

const indexOfWorkspace = (draft: Session, workspaceId: string): number => draft.workspaces.findIndex((workspace) => workspace.id === workspaceId)

export const moveWorkspaceToIn = (draft: Session, workspaceId: string, beforeWorkspaceId: string | undefined, groupId: string | undefined): void => {
  const index = indexOfWorkspace(draft, workspaceId)
  if (index < 0) {
    return
  }
  const current = draft.workspaces[index]
  const next = draft.workspaces[index + 1]
  if (current && current.group === (groupId || undefined) && (beforeWorkspaceId === workspaceId || beforeWorkspaceId === next?.id)) {
    return
  }
  const [workspace] = draft.workspaces.splice(index, 1)
  if (!workspace) {
    return
  }
  if (groupId) {
    workspace.group = groupId
  } else {
    delete workspace.group
  }
  const before = beforeWorkspaceId === workspaceId ? index : beforeWorkspaceId ? indexOfWorkspace(draft, beforeWorkspaceId) : -1
  draft.workspaces.splice(before < 0 ? draft.workspaces.length : before, 0, workspace)
}

export const moveWorkspaceIn = (draft: Session, workspaceId: string, offset: number): void => {
  const workspaces = draft.workspaces
  const index = indexOfWorkspace(draft, workspaceId)
  const workspace = workspaces[index]
  if (!workspace) {
    return
  }
  const neighbor = workspaces[index + offset]
  if (neighbor && neighbor.group === workspace.group) {
    workspaces.splice(index, 1)
    workspaces.splice(index + offset, 0, workspace)
  } else if (workspace.group) {
    delete workspace.group
  } else if (neighbor?.group) {
    const group = findGroup(draft, neighbor.group)
    if (group && !group.collapsed) {
      workspace.group = group.id
      return
    }
    const { first, last } = groupBounds(workspaces, neighbor.group)
    workspaces.splice(index, 1)
    workspaces.splice(offset < 0 ? first : last, 0, workspace)
  }
}

export const joinGroupIn = (draft: Session, workspaceId: string, groupId: string): void => {
  if (draft.workspaces.some((workspace) => workspace.id === workspaceId && workspace.group === groupId)) {
    return
  }
  const { last } = groupBounds(draft.workspaces, groupId)
  if (last >= 0) {
    moveWorkspaceToIn(draft, workspaceId, draft.workspaces[last + 1]?.id, groupId)
  }
}

export const leaveGroupIn = (draft: Session, workspaceId: string): void => {
  const workspace = draft.workspaces.find((candidate) => candidate.id === workspaceId)
  if (workspace?.group) {
    const { last } = groupBounds(draft.workspaces, workspace.group)
    moveWorkspaceToIn(draft, workspaceId, draft.workspaces[last + 1]?.id, undefined)
  }
}

export const createGroupWithIn = (draft: Session, workspaceId: string): string | undefined => {
  const workspace = draft.workspaces.find((candidate) => candidate.id === workspaceId)
  if (!workspace) {
    return undefined
  }
  if (workspace.group && groupMembers(draft, workspace.group).length === 1) {
    return workspace.group
  }
  if (draft.groups.length >= MAX_GROUPS) {
    return undefined
  }
  if (workspace.group) {
    leaveGroupIn(draft, workspaceId)
  }
  const group: WorkspaceGroup = { id: newId(), name: nextGroupName(draft) }
  draft.groups.push(group)
  workspace.group = group.id
  return group.id
}

export const dissolveGroupIn = (draft: Session, groupId: string): void => {
  for (const workspace of groupMembers(draft, groupId)) {
    delete workspace.group
  }
}

export const moveGroupIn = (draft: Session, groupId: string, offset: number): void => {
  const { first, last } = groupBounds(draft.workspaces, groupId)
  const neighbor = draft.workspaces[offset < 0 ? first - 1 : last + 1]
  if (first < 0 || !neighbor) {
    return
  }
  const members = draft.workspaces.splice(first, last - first + 1)
  let destination = offset < 0 ? first - 1 : first + 1
  if (neighbor.group) {
    const bounds = groupBounds(draft.workspaces, neighbor.group)
    destination = offset < 0 ? bounds.first : bounds.last + 1
  }
  draft.workspaces.splice(destination, 0, ...members)
}

export const moveGroupBeforeIn = (draft: Session, groupId: string, beforeWorkspaceId: string | undefined): void => {
  const { first, last } = groupBounds(draft.workspaces, groupId)
  if (first < 0) {
    return
  }
  if (beforeWorkspaceId && draft.workspaces.slice(first, last + 1).some((workspace) => workspace.id === beforeWorkspaceId)) {
    return
  }
  if (groupLandingId(draft, beforeWorkspaceId) === draft.workspaces[last + 1]?.id) {
    return
  }
  const members = draft.workspaces.splice(first, last - first + 1)
  const target = beforeWorkspaceId ? draft.workspaces.find((workspace) => workspace.id === beforeWorkspaceId) : undefined
  const anchor = target?.group ? groupBounds(draft.workspaces, target.group).first : beforeWorkspaceId ? indexOfWorkspace(draft, beforeWorkspaceId) : draft.workspaces.length
  draft.workspaces.splice(anchor < 0 ? draft.workspaces.length : anchor, 0, ...members)
}

export const setAllGroupsCollapsedIn = (draft: Session, collapsed: boolean): void => {
  for (const group of draft.groups) {
    group.collapsed = collapsed || undefined
  }
}
