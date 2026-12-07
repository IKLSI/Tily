import { useHostStore } from '../../stores/hostStore'
import { queryContext } from './contextActions'
import { usePaneStore } from './paneStore'
import { useSessionStore } from '../../stores/sessionStore'
import { currentPane } from '../../stores/sessionSelectors'
import { terminalRegistry } from './terminalRegistry'

const relaunch = (paneId: string): void => {
  const pane = currentPane(paneId)
  if (!pane) {
    return
  }
  usePaneStore.getState().clear(paneId)
  terminalRegistry.restart(pane)
  terminalRegistry.get(paneId)?.terminal.focus()
  useHostStore.getState().setStatus(`Nouveau shell « ${pane.shell} » lancé dans ${pane.path}.`)
}

export const restartPane = (paneId: string): void => relaunch(paneId)

export const restartPaneIn = (paneId: string, path: string): void => {
  useSessionStore.getState().setPanePath(paneId, path)
  queryContext(paneId)
  relaunch(paneId)
}

export const dismissPaneState = (paneId: string): void => {
  usePaneStore.getState().dismiss(paneId)
  terminalRegistry.get(paneId)?.terminal.focus()
}

export const changePaneShell = (paneId: string, shellId: string): void => {
  useSessionStore.getState().setPaneShell(paneId, shellId)
  relaunch(paneId)
}
