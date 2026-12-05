import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore } from '../../stores/uiStore'

export const createGroupAndRename = (workspaceId: string): void => {
  const groupId = useSessionStore.getState().createGroupWith(workspaceId)
  if (groupId) {
    useUiStore.getState().startRenamingGroup(groupId)
  }
}
