import { folderKey, isWithinFolder, sameFolder } from '../../model/paths'
import { allPanes, findWorkspace, folderName, paneLocation, panesOf, type Pane, type Session } from '../../model/session'
import { AgentState, type GitContext, type PaneAgent } from '../../bridge/messages'
import type { WorktreeRemovalPane } from './worktreeStore'

export interface WorktreeTarget {
  path: string
  name: string
  branch?: string
}

const ACTIVE_AGENT_STATES = new Set([AgentState.Working, AgentState.Waiting, AgentState.Unknown])

export const repositoryLabel = (repository: string, project: string): string => {
  if (sameFolder(repository, project)) {
    return folderName(repository)
  }
  return isWithinFolder(repository, project) ? repository.slice(project.replace(/\/+$/, '').length + 1) : repository
}

export const parentFolder = (path: string): string => path.replace(/\/+$/, '').split('/').slice(0, -1).join('/')

export const worktreeTarget = (path: string): WorktreeTarget => ({ path, name: folderName(path) })

export const panesWithin = (session: Session, folder: string): Pane[] => allPanes(session).filter((pane) => isWithinFolder(pane.path, folder))

export const removalPanes = (session: Session, folder: string, agents: Record<string, PaneAgent>): WorktreeRemovalPane[] =>
  session.workspaces.flatMap((workspace) =>
    workspace.tabs.flatMap((tab) =>
      panesOf(tab.tree)
        .filter((pane) => isWithinFolder(pane.path, folder))
        .map((pane) => {
          const agent = agents[pane.id]
          return {
            paneId: pane.id,
            label: paneLocation(workspace.name, tab.name, pane.path),
            agent: agent !== undefined && ACTIVE_AGENT_STATES.has(agent.state),
          }
        }),
    ),
  )

const worktreesOfPanes = (panes: Pane[], contexts: Record<string, GitContext>): WorktreeTarget[] => {
  const targets = new Map<string, WorktreeTarget>()
  for (const pane of panes) {
    const context = contexts[pane.id]
    const root = context?.worktreeRoot
    if (root && !targets.has(folderKey(root))) {
      targets.set(folderKey(root), { ...worktreeTarget(root), branch: context.branch ?? undefined })
    }
  }
  return [...targets.values()]
}

export const worktreesOfTabs = (session: Session, workspaceId: string, tabId: string | undefined, contexts: Record<string, GitContext>): WorktreeTarget[] => {
  const tabs = findWorkspace(session, workspaceId)?.tabs.filter((tab) => tabId === undefined || tab.id === tabId) ?? []
  return worktreesOfPanes(
    tabs.flatMap((tab) => panesOf(tab.tree)),
    contexts,
  )
}
