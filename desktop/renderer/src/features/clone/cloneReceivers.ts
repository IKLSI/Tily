import type { ClonePlan } from '../../bridge/cloneMessages'
import { changeCloneDraft, openClonedRepository } from './cloneActions'
import { useCloneStore } from './cloneStore'

export const receiveClonePlan = (request: number, plan: ClonePlan, roots: string[]): void => useCloneStore.getState().receivePlan(request, plan, roots)

export const receiveCloneSuggestion = (request: number, address: string | undefined): void => {
  const { draft, suggestRequest } = useCloneStore.getState()
  if (address && draft?.url === '' && request === suggestRequest) {
    changeCloneDraft({ url: address })
  }
}

export const receiveCloneFolderPicked = (path: string): void => changeCloneDraft({ folder: path })

export const receiveCloneProgress = (message: string): void => useCloneStore.getState().setProgress(message)

export const receiveCloneDone = (request: number, path: string, name: string, install: string | undefined, claude: string | undefined): void => {
  const store = useCloneStore.getState()
  const task = store.takeTask(request)
  store.setProgress(null)
  if (task?.fromDialog) {
    store.setDraft(null)
  }
  openClonedRepository(path, name, task?.inActiveWorkspace ?? false, install, claude)
}

export const receiveCloneFailed = (request: number, message: string, output: string | undefined): void => {
  const store = useCloneStore.getState()
  const task = store.takeTask(request)
  store.setProgress(null)
  if (task?.fromDialog && store.draft) {
    store.setFailure({ message, output })
  }
}
