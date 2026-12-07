import { CLONE_FOLDER_FIELD } from '../features/clone/cloneActions'
import { receiveCloneFolderPicked } from '../features/clone/cloneReceivers'
import { PROJECT_REPOSITORY_FIELD, receiveProjectRepositoryPicked } from '../features/projects/projectOpenActions'
import { WORKTREE_FOLDER_FIELD, WORKTREE_REPOSITORY_FIELD } from '../features/worktrees/worktreeActions'
import { receiveWorktreeFolderPicked, receiveWorktreeRepositoryPicked } from '../features/worktrees/worktreeReceivers'
import { useHostStore } from '../stores/hostStore'

const PICKED_PATH_RECEIVERS: Record<string, (path: string) => void> = {
  [WORKTREE_REPOSITORY_FIELD]: receiveWorktreeRepositoryPicked,
  [WORKTREE_FOLDER_FIELD]: receiveWorktreeFolderPicked,
  [CLONE_FOLDER_FIELD]: receiveCloneFolderPicked,
  [PROJECT_REPOSITORY_FIELD]: receiveProjectRepositoryPicked,
}

export const routePickedPath = (field: string, path: string): void => {
  const receive = PICKED_PATH_RECEIVERS[field]
  if (receive) {
    receive(path)
  } else {
    useHostStore.getState().setPickedPath({ field, path })
  }
}
