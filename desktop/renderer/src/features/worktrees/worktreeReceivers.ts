import { WorktreeOperation, type WorktreePlan } from '../../bridge/worktreeMessages'
import { useWorktreeStore } from './worktreeStore'
import { applyWorktreeSources, changeWorktreeDraft, changeWorktreeFolder, openCreatedWorktree } from './worktreeActions'

export const receiveWorktreeSources = applyWorktreeSources

export const receiveWorktreeRepositoryPicked = (path: string): void => changeWorktreeDraft({ repository: path })

export const receiveWorktreeFolderPicked = (path: string): void => changeWorktreeFolder(path)

export const receiveWorktreePlan = (request: number, plan: WorktreePlan): void => useWorktreeStore.getState().receivePlan(request, plan)

export const receiveWorktreeCreated = (request: number | undefined, path: string, name: string, install: string | undefined, claude: string | undefined): void => {
  const { tasks, setDraft } = useWorktreeStore.getState()
  if (tasks.some((task) => task.request === request && task.fromDialog)) {
    setDraft(null)
  }
  openCreatedWorktree(path, name, install, claude)
}

export const receiveWorktreeDone = (request: number | undefined): void => {
  useWorktreeStore.getState().takeTask(request)
}

export const receiveWorktreeFailed = (request: number | undefined, operation: WorktreeOperation, message: string, output: string | undefined): void => {
  const store = useWorktreeStore.getState()
  const task = store.takeTask(request)
  const failure = { message, output }
  if (task?.removal && !store.removal) {
    store.setRemoval({ ...task.removal, failure })
  } else if (operation === WorktreeOperation.Create && task?.fromDialog && store.draft) {
    store.setCreateFailure(failure)
  }
}
