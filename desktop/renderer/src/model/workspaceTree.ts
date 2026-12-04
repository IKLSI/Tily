import type { Session, Workspace, WorkspaceGroup } from './session'

const nameCollator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

const byName = <T extends { name: string }>(items: T[]): T[] => items.toSorted((left, right) => nameCollator.compare(left.name, right.name))

const workspaceExpanded = (session: Pick<Session, 'active'>, workspace: Workspace): boolean => workspace.expanded ?? workspace.id === session.active

export const sortedWorkspaces = (workspaces: Workspace[], groups: WorkspaceGroup[] = []): Workspace[] => {
  const known = new Set(groups.map((group) => group.id))
  const grouped = byName(groups).flatMap((group) => byName(workspaces.filter((workspace) => workspace.group === group.id)))
  return [...grouped, ...byName(workspaces.filter((workspace) => workspace.group === undefined || !known.has(workspace.group)))]
}

export const sortedTabs = <T extends { name: string }>(tabs: T[]): T[] => byName(tabs)

export const workspaceTreeUnfolded = (session: Pick<Session, 'active' | 'workspaces' | 'groups'>): boolean =>
  session.workspaces.some((workspace) => workspaceExpanded(session, workspace)) || session.groups.some((group) => !group.collapsed)
