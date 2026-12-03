import { workspaceTreeUnfolded } from '../../model/workspaceTree'
import { useSessionStore } from '../../stores/sessionStore'
import { setWorkspaceTreeFoldedIn, sortWorkspaceTreeIn } from './workspaceTreeMutations'

export const sortWorkspaceTree = (): void => useSessionStore.getState().change(sortWorkspaceTreeIn)

export const toggleWorkspaceTreeFolding = (): void => {
  const session = useSessionStore.getState().session
  if (!session) {
    return
  }
  const folded = workspaceTreeUnfolded(session)
  useSessionStore.getState().change((draft) => setWorkspaceTreeFoldedIn(draft, folded))
}
