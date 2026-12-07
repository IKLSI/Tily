import { bridge } from '../../bridge/bridge'
import { TransferDestination, type ExportedTerminal, type TransferPayload } from '../../bridge/windowMessages'
import { allTabs, findWorkspace, isBrowserPane, panesOf, type Workspace } from '../../model/session'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore } from '../../stores/uiStore'
import { findTabs, insertTabs, sessionWithTabs, takeTabs } from '../../stores/windowTransfers'
import { terminalRegistry } from '../terminal/terminalRegistry'
import { isDetachedWindow } from './windowRole'

const LAST_TAB_STATUS = 'Détachement impossible : la fenêtre principale doit garder au moins un onglet.'
const BROWSER_STATUS = 'Détachement impossible : un onglet contenant un pane navigateur reste dans la fenêtre principale.'

let transferring = false

export const isTransferring = (): boolean => transferring

const HOLD_TIMEOUT_MS = 5_000
const HOLD_TIMEOUT_STATUS = 'Transfert impossible : la fenêtre n’a pas répondu à temps.'
const TRANSFER_FAILED_STATUS = 'Transfert impossible : une erreur est survenue, les onglets restent dans leur fenêtre.'

const waitForHold = (): Promise<boolean> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => {
      stop()
      resolve(false)
    }, HOLD_TIMEOUT_MS)
    const stop = bridge.on('window.held', () => {
      clearTimeout(timer)
      stop()
      resolve(true)
    })
  })

const allTabIds = (): string[] => {
  const { session } = useSessionStore.getState()
  return session ? allTabs(session).map((tab) => tab.id) : []
}

const workspaceById = (workspaceId: string): Workspace | undefined => {
  const { session } = useSessionStore.getState()
  return session ? findWorkspace(session, workspaceId) : undefined
}

const transferTabs = async (tabIds: string[], to: TransferDestination): Promise<void> => {
  const session = useSessionStore.getState().session
  if (!session || transferring || tabIds.length === 0) {
    return
  }
  const tabs = findTabs(session, tabIds)
  const panes = tabs.flatMap((tab) => panesOf(tab.tree))
  if (panes.some(isBrowserPane)) {
    useHostStore.getState().setStatus(BROWSER_STATUS)
    return
  }
  transferring = true
  const paneIds = panes.map((pane) => pane.id)
  let transferred = false
  try {
    const held = waitForHold()
    bridge.send({ type: 'window.hold', panes: paneIds })
    if (!(await held)) {
      useHostStore.getState().setStatus(HOLD_TIMEOUT_STATUS)
      return
    }
    const terminals: Record<string, ExportedTerminal> = {}
    for (const paneId of paneIds) {
      const exported = await terminalRegistry.exportTerminal(paneId)
      if (exported) {
        terminals[paneId] = exported
      }
    }
    if (paneIds.includes(useUiStore.getState().zoomedPaneId ?? '')) {
      useUiStore.getState().clearPaneZoom()
    }
    paneIds.forEach((paneId) => terminalRegistry.release(paneId))
    let taken: TransferPayload['tabs'] = []
    useSessionStore.getState().change((draft) => {
      taken = takeTabs(draft, tabIds)
    })
    bridge.send({ type: 'window.transfer', to, panes: paneIds, payload: { tabs: taken, terminals } })
    transferred = true
    if (isDetachedWindow() && useSessionStore.getState().session?.workspaces.length === 0) {
      bridge.send({ type: 'window.empty' })
    }
  } catch (error) {
    console.error('Transfert de fenêtre en échec :', error)
    useHostStore.getState().setStatus(TRANSFER_FAILED_STATUS)
  } finally {
    if (!transferred) {
      bridge.send({ type: 'window.release', panes: paneIds })
    }
    transferring = false
  }
}

export const detachTab = (tabId: string): Promise<void> => {
  if (!isDetachedWindow() && allTabIds().length < 2) {
    useHostStore.getState().setStatus(LAST_TAB_STATUS)
    return Promise.resolve()
  }
  return transferTabs([tabId], TransferDestination.New)
}

export const detachWorkspace = (workspaceId: string): Promise<void> => {
  const workspace = workspaceById(workspaceId)
  if (!workspace) {
    return Promise.resolve()
  }
  if (!isDetachedWindow() && allTabIds().length <= workspace.tabs.length) {
    useHostStore.getState().setStatus(LAST_TAB_STATUS)
    return Promise.resolve()
  }
  return transferTabs(workspace.tabs.map((tab) => tab.id), TransferDestination.New)
}

export const attachWorkspace = (workspaceId: string): Promise<void> =>
  transferTabs(workspaceById(workspaceId)?.tabs.map((tab) => tab.id) ?? [], TransferDestination.Main)

export const attachTab = (tabId: string): Promise<void> => transferTabs([tabId], TransferDestination.Main)

export const attachAllTabs = (): Promise<void> => transferTabs(allTabIds(), TransferDestination.Main)

export const receiveTransfer = (payload: TransferPayload): void => {
  const paneIds: string[] = []
  for (const { tab } of payload.tabs) {
    for (const pane of panesOf(tab.tree)) {
      paneIds.push(pane.id)
      const exported = payload.terminals[pane.id]
      if (exported) {
        terminalRegistry.adopt(pane, exported)
      }
    }
  }
  const { session, load, change } = useSessionStore.getState()
  if (session) {
    change((draft) => insertTabs(draft, payload.tabs))
  } else {
    load(sessionWithTabs(payload.tabs))
  }
  bridge.send({ type: 'window.adopted', panes: paneIds })
}
