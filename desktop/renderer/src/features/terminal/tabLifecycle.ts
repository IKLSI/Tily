import { findWorkspace, panesOf, tabAt, workspaceCountLabel, type Tab, findTab, findTabOfPane, findHolderOfPane, findWorkspaceOfTab } from '../../model/session'
import { findGroup, groupMembers } from '../../model/workspaceGroups'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { currentTab } from '../../stores/sessionSelectors'
import { useUiStore } from '../../stores/uiStore'
import { requestClose } from './closeGuard'
import { terminalRegistry } from './terminalRegistry'
import { keepClosedTabText, takeClosedTabText } from './textPersistence'
import { focusPane } from './terminalActions'
import { restoreHint } from '../keyboard/shortcutLabels'

const CLAUDE_COMMAND = 'claude'
const PANE_ALONE_STATUS = 'Ce pane est déjà seul dans son onglet.'
const PANE_MOVED_STATUS = 'Pane déplacé dans un nouvel onglet : son terminal continue de tourner.'

const tabOf = (tabId: string) => {
  const { session } = useSessionStore.getState()
  return session ? findTab(session, tabId) : undefined
}

const paneIdsOf = (tab: Tab): string[] => panesOf(tab.tree).map((pane) => pane.id)

const tabOfPaneId = (paneId: string) => {
  const { session } = useSessionStore.getState()
  return session ? findTabOfPane(session, paneId) : undefined
}

export const openClaudeTab = (shell: string): void => {
  useSessionStore.getState().newTab(shell)
  const tab = currentTab()
  if (tab) {
    terminalRegistry.runAtStart(tab.active, CLAUDE_COMMAND)
  }
}

export const movePaneToNewTab = (paneId: string): void => {
  const tab = tabOfPaneId(paneId)
  if (!tab) {
    return
  }
  if (panesOf(tab.tree).length < 2) {
    useHostStore.getState().setStatus(PANE_ALONE_STATUS)
    return
  }
  if (useUiStore.getState().zoomedPaneId === paneId) {
    useUiStore.getState().clearPaneZoom()
  }
  useSessionStore.getState().movePaneToNewTab(paneId)
  useHostStore.getState().setStatus(PANE_MOVED_STATUS)
  requestAnimationFrame(() => focusPane(paneId))
}

export const movePaneToTab = (paneId: string, targetTabId: string): void => {
  const target = tabOf(targetTabId)
  const { session } = useSessionStore.getState()
  const sourceWorkspace = session ? findHolderOfPane(session, paneId)?.workspace : undefined
  if (!target || !sourceWorkspace) {
    return
  }
  if (sourceWorkspace.tabs.length === 1 && panesOf(tabAt(sourceWorkspace, 0).tree).length === 1) {
    useHostStore.getState().setStatus(`Ce pane est le dernier du workspace « ${sourceWorkspace.name} » : il ne peut pas le quitter sans le fermer.`)
    return
  }
  if (useUiStore.getState().zoomedPaneId === paneId) {
    useUiStore.getState().clearPaneZoom()
  }
  useSessionStore.getState().movePaneToTab(paneId, targetTabId)
  useHostStore.getState().setStatus(`Pane déplacé dans l’onglet « ${target.name} » : son terminal continue de tourner.`)
  requestAnimationFrame(() => focusPane(paneId))
}

const closeKeepingText = (paneIds: string[], close: () => void, status: string): Promise<void> =>
  terminalRegistry.flushedSnapshot(paneIds).then((text) => {
    close()
    keepClosedTabText(text)
    useHostStore.getState().setStatus(status)
  })

const closeTabsNow = (tabIds: string[]): Promise<void> => {
  const tabs = tabIds.map(tabOf).filter((tab): tab is Tab => tab !== undefined)
  if (tabs.length === 0) {
    return Promise.resolve()
  }
  const { closeTab } = useSessionStore.getState()
  const status = tabs.length === 1 ? `Onglet fermé. ${restoreHint()} le rouvre avec un nouveau terminal.` : `${tabs.length} onglets fermés. ${restoreHint()} rouvre les derniers un par un.`
  return closeKeepingText(tabs.flatMap(paneIdsOf), () => tabs.forEach((tab) => closeTab(tab.id)), status)
}

const closeTabNow = (tabId: string): Promise<void> => closeTabsNow([tabId])

export const closeTabWithoutAsking = (tabId: string): Promise<void> => closeTabNow(tabId)

export const closePaneWithoutAsking = async (paneId: string): Promise<void> => {
  const tab = tabOfPaneId(paneId)
  if (!tab) {
    return
  }
  if (panesOf(tab.tree).length === 1) {
    await closeTabNow(tab.id)
  } else {
    useSessionStore.getState().closePane(paneId)
  }
}

export const closeTabKeepingText = (tabId: string): void => {
  const tab = tabOf(tabId)
  if (tab) {
    requestClose(`Fermer l’onglet « ${tab.name} » ?`, paneIdsOf(tab), () => void closeTabNow(tabId))
  }
}

export const closeOtherTabsKeepingText = (tabId: string): void => {
  const { session } = useSessionStore.getState()
  const others = (session ? findWorkspaceOfTab(session, tabId) : undefined)?.tabs.filter((tab) => tab.id !== tabId) ?? []
  if (others.length > 0) {
    const title = others.length === 1 ? 'Fermer l’autre onglet ?' : `Fermer les ${others.length} autres onglets ?`
    requestClose(title, others.flatMap(paneIdsOf), () => void closeTabsNow(others.map((tab) => tab.id)))
  }
}

export enum FollowingTabs {
  Right = 'de droite',
  Below = 'en dessous',
}

export const closeTabsToRightKeepingText = (tabId: string, wording = FollowingTabs.Right): void => {
  const { session } = useSessionStore.getState()
  const tabs = (session ? findWorkspaceOfTab(session, tabId) : undefined)?.tabs ?? []
  const right = tabs.slice(tabs.findIndex((tab) => tab.id === tabId) + 1)
  if (right.length > 0) {
    const title = right.length === 1 ? `Fermer l’onglet ${wording} ?` : `Fermer les ${right.length} onglets ${wording} ?`
    requestClose(title, right.flatMap(paneIdsOf), () => void closeTabsNow(right.map((tab) => tab.id)))
  }
}

const closeWorkspaceNow = (workspaceId: string): void => {
  const { session, closeTab } = useSessionStore.getState()
  const workspace = session ? findWorkspace(session, workspaceId) : undefined
  if (!workspace) {
    return
  }
  const tabIds = workspace.tabs.map((tab) => tab.id)
  void closeKeepingText(workspace.tabs.flatMap(paneIdsOf), () => tabIds.forEach((id) => closeTab(id)), `Workspace « ${workspace.name} » fermé. ${restoreHint()} rouvre ses derniers onglets un par un.`)
}

export const closeWorkspaceKeepingText = (workspaceId: string): void => {
  const { session } = useSessionStore.getState()
  const workspace = session ? findWorkspace(session, workspaceId) : undefined
  if (workspace) {
    requestClose(`Fermer le workspace « ${workspace.name} » ?`, workspace.tabs.flatMap(paneIdsOf), () => closeWorkspaceNow(workspaceId))
  }
}

const closeGroupNow = (groupId: string): void => {
  const { session, closeGroup } = useSessionStore.getState()
  const members = session ? groupMembers(session, groupId) : []
  const group = session ? findGroup(session, groupId) : undefined
  if (!group || members.length === 0) {
    return
  }
  void closeKeepingText(members.flatMap((workspace) => workspace.tabs.flatMap(paneIdsOf)), () => closeGroup(groupId), `Groupe « ${group.name} » fermé : ${workspaceCountLabel(members.length)}. ${restoreHint()} rouvre leurs derniers onglets un par un.`)
}

export const closeGroupKeepingText = (groupId: string): void => {
  const { session } = useSessionStore.getState()
  const group = session ? findGroup(session, groupId) : undefined
  const members = session ? groupMembers(session, groupId) : []
  if (group && members.length > 0) {
    requestClose(`Fermer le groupe « ${group.name} » et ses ${workspaceCountLabel(members.length)} ?`, members.flatMap((workspace) => workspace.tabs.flatMap(paneIdsOf)), () => closeGroupNow(groupId))
  }
}

export const closePaneKeepingText = (paneId: string): void => {
  const { session, closePane } = useSessionStore.getState()
  const tab = session ? findTabOfPane(session, paneId) : undefined
  if (!tab) {
    return
  }
  if (panesOf(tab.tree).length === 1) {
    closeTabKeepingText(tab.id)
  } else {
    requestClose('Fermer le pane ?', [paneId], () => closePane(paneId))
  }
}

export const duplicateTabKeepingLayout = (tabId: string): void => {
  const tab = tabOf(tabId)
  if (tab) {
    useSessionStore.getState().duplicateTab(tabId)
    useHostStore.getState().setStatus(`Onglet « ${tab.name} » dupliqué : nouveaux terminaux dans les mêmes dossiers.`)
  }
}

const reopenClosedTab = (position?: number): void => {
  const restored = useSessionStore.getState().restoreTab(position)
  if (!restored) {
    useHostStore.getState().setStatus('Aucun onglet fermé à rouvrir.')
    return
  }
  for (const [paneId, text] of Object.entries(takeClosedTabText(restored.paneIds))) {
    terminalRegistry.prime(paneId, text)
  }
  useHostStore.getState().setStatus(`Onglet « ${restored.tab.name} » rouvert avec de nouveaux terminaux.`)
}

export const restoreClosedTab = (): void => reopenClosedTab()

export const restoreClosedTabAt = (position: number): void => reopenClosedTab(position)
