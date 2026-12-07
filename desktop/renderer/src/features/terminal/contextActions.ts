import { bridge } from '../../bridge/bridge'
import { OpenTarget, type GitContext } from '../../bridge/messages'
import { requestBranchMergeRequests } from '../forge/mergeRequestActions'
import { StatusLevel, useHostStore } from '../../stores/hostStore'
import { currentPane } from '../../stores/sessionSelectors'
import { copyToClipboard } from '../../stores/clipboard'

const pendingBranchCopies = new Set<string>()

const gitSummary = (context: GitContext | undefined): string => {
  if (!context) {
    return 'Contexte Git en cours de lecture…'
  }
  if (!context.isRepository) {
    return 'Aucun dépôt Git'
  }
  if (context.detachedHead) {
    return 'HEAD détachée'
  }
  return context.branch ? `Branche : ${context.branch}` : 'Aucune branche'
}

export const queryContext = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (pane) {
    bridge.send({ type: 'context.query', pane: paneId, path: pane.path })
  }
}

export const receiveContext = (paneId: string, path: string, git: GitContext): void => {
  useHostStore.getState().setContext(paneId, git)
  if (git.branch) {
    requestBranchMergeRequests(path, git.branch)
  }
  if (pendingBranchCopies.delete(paneId)) {
    copyBranchFrom(git, path)
  }
}

const copyBranchFrom = (git: GitContext, path: string): void => {
  if (git.branch) {
    copyToClipboard(git.branch, `Branche « ${git.branch} » copiée.`)
  } else {
    useHostStore.getState().setStatus(`${gitSummary(git)} dans ${path} : rien à copier.`, StatusLevel.Warning)
  }
}

export const copyPanePath = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (pane) {
    copyToClipboard(pane.path, `Chemin copié : ${pane.path}`)
  }
}

export const copyPaneBranch = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (!pane) {
    return
  }
  const known = useHostStore.getState().contexts[paneId]
  if (known) {
    copyBranchFrom(known, pane.path)
    return
  }
  pendingBranchCopies.add(paneId)
  queryContext(paneId)
}

export const openPaneFolder = (paneId: string, target: OpenTarget): void => {
  const pane = currentPane(paneId)
  if (pane) {
    bridge.send({ type: 'context.open', pane: paneId, path: pane.path, target })
    useHostStore.getState().setStatus(`${target === OpenTarget.Editor ? 'Éditeur' : 'Finder'} ouvert sur ${pane.path}`)
  }
}
