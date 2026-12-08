import { bridge } from '../../bridge/bridge'
import { OpenTarget, type GitContext } from '../../bridge/messages'
import { requestBranchMergeRequests } from '../forge/mergeRequestActions'
import { useHostStore } from '../../stores/hostStore'
import { currentPane } from '../../stores/sessionSelectors'
import { copyToClipboard } from '../../stores/clipboard'

const pendingBranchCopies = new Set<string>()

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
    copyBranchFrom(git)
  }
}

const copyBranchFrom = (git: GitContext): void => {
  if (git.branch) {
    copyToClipboard(git.branch)
  }
}

export const copyPanePath = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (pane) {
    copyToClipboard(pane.path)
  }
}

export const copyPaneBranch = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (!pane) {
    return
  }
  const known = useHostStore.getState().contexts[paneId]
  if (known) {
    copyBranchFrom(known)
    return
  }
  pendingBranchCopies.add(paneId)
  queryContext(paneId)
}

export const openPaneFolder = (paneId: string, target: OpenTarget): void => {
  const pane = currentPane(paneId)
  if (pane) {
    bridge.send({ type: 'context.open', pane: paneId, path: pane.path, target })
  }
}
