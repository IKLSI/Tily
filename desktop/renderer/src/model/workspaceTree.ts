import type { Session, Workspace } from './session'

const nameCollator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

const byName = <T extends { name: string }>(items: T[]): T[] => items.toSorted((left, right) => nameCollator.compare(left.name, right.name))

export const workspaceExpanded = (session: Pick<Session, 'active'>, workspace: Workspace): boolean => workspace.expanded ?? workspace.id === session.active

export const sortedWorkspaces = (workspaces: Workspace[]): Workspace[] => byName(workspaces)

export const sortedTabs = <T extends { name: string }>(tabs: T[]): T[] => byName(tabs)

export const workspaceTreeUnfolded = (session: Pick<Session, 'active' | 'workspaces'>): boolean => session.workspaces.some((workspace) => workspaceExpanded(session, workspace))
