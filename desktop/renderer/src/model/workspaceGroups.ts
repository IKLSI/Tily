import type { Session, Workspace, WorkspaceGroup } from './session'

export interface WorkspaceBlock {
  group?: WorkspaceGroup
  workspaces: Workspace[]
  firstMemberId: string
  afterWorkspaceId: string | undefined
}

export const findGroup = (session: Pick<Session, 'groups'>, groupId: string | undefined): WorkspaceGroup | undefined => (groupId ? session.groups.find((group) => group.id === groupId) : undefined)

export const groupMembers = (session: Pick<Session, 'workspaces'>, groupId: string): Workspace[] => session.workspaces.filter((workspace) => workspace.group === groupId)

export const groupOfWorkspace = (session: Pick<Session, 'workspaces' | 'groups'>, workspaceId: string): WorkspaceGroup | undefined =>
  findGroup(session, session.workspaces.find((workspace) => workspace.id === workspaceId)?.group)

let previousBlocks = new Map<string, WorkspaceBlock>()

const sameBlock = (previous: WorkspaceBlock, block: WorkspaceBlock): boolean =>
  previous.group === block.group &&
  previous.afterWorkspaceId === block.afterWorkspaceId &&
  previous.workspaces.length === block.workspaces.length &&
  previous.workspaces.every((workspace, index) => workspace === block.workspaces[index])

export const workspaceBlocks = (session: Pick<Session, 'workspaces' | 'groups'>): WorkspaceBlock[] => {
  const blocks: WorkspaceBlock[] = []
  const groupsById = new Map(session.groups.map((group) => [group.id, group]))
  session.workspaces.forEach((workspace, index) => {
    const last = blocks.at(-1)
    const group = workspace.group === undefined ? undefined : groupsById.get(workspace.group)
    const afterWorkspaceId = session.workspaces[index + 1]?.id
    if (group && last?.group === group) {
      last.workspaces.push(workspace)
      last.afterWorkspaceId = afterWorkspaceId
    } else {
      blocks.push({ group, workspaces: [workspace], firstMemberId: workspace.id, afterWorkspaceId })
    }
  })
  const reused = blocks.map((block) => {
    const previous = previousBlocks.get(block.firstMemberId)
    return previous && sameBlock(previous, block) ? previous : block
  })
  previousBlocks = new Map(reused.map((block) => [block.firstMemberId, block]))
  return reused
}

export const groupLandingId = (session: Pick<Session, 'workspaces'>, beforeWorkspaceId: string | undefined): string | undefined => {
  const group = session.workspaces.find((workspace) => workspace.id === beforeWorkspaceId)?.group
  return group ? session.workspaces[groupBounds(session.workspaces, group).first]?.id : beforeWorkspaceId
}

export const groupBounds = (workspaces: Workspace[], groupId: string): { first: number; last: number } => ({
  first: workspaces.findIndex((workspace) => workspace.group === groupId),
  last: workspaces.findLastIndex((workspace) => workspace.group === groupId),
})

export const nextGroupName = (session: Pick<Session, 'groups'>): string => {
  const names = new Set(session.groups.map((group) => group.name))
  let number = 1
  while (names.has(`Groupe ${number}`)) {
    number++
  }
  return `Groupe ${number}`
}

export const canMoveGroup = (session: Pick<Session, 'workspaces'>, groupId: string, offset: number): boolean => {
  const { first, last } = groupBounds(session.workspaces, groupId)
  return first >= 0 && (offset < 0 ? first > 0 : last < session.workspaces.length - 1)
}

const contiguousOrder = (workspaces: Workspace[]): Workspace[] => {
  const membersByGroup = new Map<string, Workspace[]>()
  for (const workspace of workspaces) {
    const members = workspace.group ? membersByGroup.get(workspace.group) : undefined
    if (members) {
      members.push(workspace)
    } else if (workspace.group) {
      membersByGroup.set(workspace.group, [workspace])
    }
  }
  return workspaces.flatMap((workspace) => {
    if (!workspace.group) {
      return [workspace]
    }
    const members = membersByGroup.get(workspace.group)
    membersByGroup.delete(workspace.group)
    return members ?? []
  })
}

export const settleGroups = (draft: Session, previousActive: string): void => {
  if (draft.groups.length === 0 && draft.workspaces.every((workspace) => workspace.group === undefined)) {
    return
  }
  const known = new Set(draft.groups.map((group) => group.id))
  for (const workspace of draft.workspaces) {
    if (workspace.group !== undefined && !known.has(workspace.group)) {
      delete workspace.group
    }
  }
  const ordered = contiguousOrder(draft.workspaces)
  if (ordered.some((workspace, index) => workspace !== draft.workspaces[index])) {
    draft.workspaces = ordered
  }
  const used = new Set(draft.workspaces.flatMap((workspace) => workspace.group ?? []))
  if (draft.groups.some((group) => !used.has(group.id))) {
    draft.groups = draft.groups.filter((group) => used.has(group.id))
  }
  if (draft.active !== previousActive) {
    const group = groupOfWorkspace(draft, draft.active)
    if (group?.collapsed) {
      group.collapsed = false
    }
  }
}
