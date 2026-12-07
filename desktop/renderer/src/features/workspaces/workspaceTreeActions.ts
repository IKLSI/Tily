import { DEFAULT_SHELL, nextWorkspaceName } from '../../model/session'
import { workspaceTreeUnfolded } from '../../model/workspaceTree'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { RenameOrigin, useUiStore } from '../../stores/uiStore'
import { setWorkspaceTreeFoldedIn, sortWorkspaceTreeIn } from './workspaceTreeMutations'

export const createWorkspaceAndRename = (groupId?: string): void => {
  const { session, newWorkspace } = useSessionStore.getState()
  const workspaceId = newWorkspace(nextWorkspaceName(session), useHostStore.getState().home, DEFAULT_SHELL, groupId)
  useUiStore.getState().startRenamingWorkspace(workspaceId, RenameOrigin.Panel)
}

export const sortWorkspaceTree = (): void => useSessionStore.getState().change(sortWorkspaceTreeIn)

export const toggleWorkspaceTreeFolding = (): void => {
  const session = useSessionStore.getState().session
  if (!session) {
    return
  }
  const folded = workspaceTreeUnfolded(session)
  useSessionStore.getState().change((draft) => setWorkspaceTreeFoldedIn(draft, folded))
}
