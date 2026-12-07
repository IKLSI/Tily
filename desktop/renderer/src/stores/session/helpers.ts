import { produce } from 'immer'
import { findGroup, settleGroups } from '../../model/workspaceGroups'
import { activeTab, activeWorkspace, findHolderOfPane, tabNameFor, type ClosedTab, type Session, type Tab, type Workspace } from '../../model/session'

interface MutateOptions {
  settle: boolean
}

const NON_STRUCTURAL: MutateOptions = { settle: false }

export const mutateSession = (session: Session | null, mutate: (draft: Session) => void, options: MutateOptions = { settle: true }): Session | null =>
  session
    ? produce(session, (draft) => {
        const previousActive = draft.active
        mutate(draft)
        if (options.settle) {
          settleGroups(draft, previousActive)
        }
      })
    : session

export const applyIfChanged = (get: () => { session: Session | null }, set: (state: { session: Session | null }) => void, mutate: (draft: Session) => void): boolean => {
  const before = get().session
  const after = mutateSession(before, mutate)
  set({ session: after })
  return after !== before
}

export const mutateContent = (session: Session | null, mutate: (draft: Session) => void): Session | null => mutateSession(session, mutate, NON_STRUCTURAL)

export const mutateWorkspace = (session: Session | null, mutate: (workspace: Workspace, draft: Session) => void): Session | null =>
  mutateSession(
    session,
    (draft) => {
      const workspace = activeWorkspace(draft)
      if (workspace) {
        mutate(workspace, draft)
      }
    },
    NON_STRUCTURAL,
  )

export const mutateTab = (session: Session | null, mutate: (tab: Tab, workspace: Workspace, draft: Session) => void): Session | null =>
  mutateWorkspace(session, (workspace, draft) => mutate(activeTab(workspace), workspace, draft))

export const rightPanelOpen = (session: Session | null): boolean => {
  const workspace = session ? activeWorkspace(session) : undefined
  return Boolean(workspace && activeTab(workspace).explorer)
}

export const pathChanges = (session: Session | null, paneId: string, path: string): boolean => {
  const holder = session ? findHolderOfPane(session, paneId) : undefined
  return holder !== undefined && (holder.pane.path !== path || tabNameFor(holder.tab, paneId, path) !== holder.tab.name)
}

export const closedTabOf = (draft: Session, workspace: Workspace, tab: Tab, index: number, workspaceEmptied: boolean): ClosedTab => {
  const closed: ClosedTab = { workspaceId: workspace.id, workspaceName: workspace.name, index, tab }
  if (workspaceEmptied && workspace.note) {
    closed.workspaceNote = workspace.note
  }
  const group = workspaceEmptied ? findGroup(draft, workspace.group) : undefined
  if (group) {
    closed.workspaceGroup = { ...group }
  }
  return closed
}
