import { createWorkspaceAndRename } from '../features/workspaces/workspaceTreeActions'
import { BrowserPlacement, openBrowser } from '../features/browser/browserActions'
import { findWorkspace, type SplitAxis } from '../model/session'
import { Command, runCommand } from '../features/keyboard/shortcuts'
import { useSessionStore } from '../stores/sessionStore'
import { currentShell } from '../stores/sessionSelectors'
import { RenameOrigin, useUiStore } from '../stores/uiStore'
import { focusActivePane, focusFileTree } from '../features/explorer/fileExplorerActions'
import { useExplorerStore } from '../features/explorer/explorerStore'
import { focusGitPanel } from '../features/git/gitFocus'
import { openWorkspaceNotes } from '../features/right-panel/rightPanel'
import { useGitStore } from '../features/git/gitStore'
import { closeGroupKeepingText, closeTabKeepingText, closeWorkspaceKeepingText, duplicateTabKeepingLayout } from '../features/terminal/tabLifecycle'
import { focusPane, joinPane } from '../features/terminal/terminalActions'
import { openGroupColorDialog } from '../features/appearance/appearanceActions'
import { recoverFromDialogError } from './dialogRecovery'
import { createGroupAndRename } from '../features/workspaces/workspaceGroupActions'
import type { WorkspacePanelActions } from '../features/workspaces/components/workspacePanel'

export const finishRename = (): void => {
  useUiStore.getState().stopRenamingWorkspace()
  focusActivePane()
}

export const handleCommitRename = (name: string): void => {
  const { renamingWorkspaceId } = useUiStore.getState()
  if (renamingWorkspaceId) {
    useSessionStore.getState().renameWorkspace(renamingWorkspaceId, name)
  }
  finishRename()
}

const handleStartRenameFromPanel = (workspaceId: string): void => useUiStore.getState().startRenamingWorkspace(workspaceId, RenameOrigin.Panel)

export const finishTabRename = (): void => {
  useUiStore.getState().stopRenamingTab()
  focusActivePane()
}

export const handleCommitTabRename = (name: string): void => {
  const { renamingTabId } = useUiStore.getState()
  if (renamingTabId) {
    useSessionStore.getState().renameTab(renamingTabId, name)
  }
  finishTabRename()
}

const handleSelectTab = (workspaceId: string, tabId: string): void => {
  const { selectWorkspace, selectTab } = useSessionStore.getState()
  selectWorkspace(workspaceId)
  selectTab(tabId)
  const { session } = useSessionStore.getState()
  const target = session ? findWorkspace(session, workspaceId)?.tabs.find((candidate) => candidate.id === tabId) : undefined
  if (target) {
    focusPane(target.active)
  }
}

export const handleSplit = (paneId: string, axis: SplitAxis): void => {
  const { selectPane, splitPane } = useSessionStore.getState()
  selectPane(paneId)
  splitPane(axis)
}

export const handleJoinPane = (paneId: string): void => joinPane(paneId)

export const handleNewWorkspace = (): void => createWorkspaceAndRename()

const finishGroupRename = (): void => {
  useUiStore.getState().stopRenamingGroup()
  focusActivePane()
}

const handleCommitGroupRename = (name: string): void => {
  const { renamingGroupId } = useUiStore.getState()
  if (renamingGroupId) {
    useSessionStore.getState().renameGroup(renamingGroupId, name)
  }
  finishGroupRename()
}

const handleNewWorkspaceInGroup = (groupId: string): void => createWorkspaceAndRename(groupId)

export const handleOpenProjects = (): void => runCommand(Command.Projects)

export const handleOpenSettings = (): void => runCommand(Command.Settings)

export const handleToggleSidebar = (): void => runCommand(Command.ToggleSidebar)

const handleNewTabIn = (workspaceId: string, shellId: string): void => {
  const { selectWorkspace, newTab } = useSessionStore.getState()
  selectWorkspace(workspaceId)
  newTab(shellId)
}

const handleNewBrowserIn = (workspaceId: string): void => {
  useSessionStore.getState().selectWorkspace(workspaceId)
  openBrowser(BrowserPlacement.Tab)
}

export const handleOpenTerminalAt = (path: string): void => useSessionStore.getState().newTabAt(path, currentShell())

export const handleCancelDelete = (): void => {
  useExplorerStore.getState().cancelDelete()
  focusFileTree()
}

export const handleConfirmGit = (): void => {
  const { confirmation, confirm } = useGitStore.getState()
  confirm(null)
  confirmation?.run()
  requestAnimationFrame(confirmation?.restoreFocus ?? focusGitPanel)
}

export const handleCancelGit = (): void => {
  const { confirmation, confirm } = useGitStore.getState()
  const restoreFocus = confirmation?.restoreFocus ?? focusGitPanel
  confirm(null)
  restoreFocus()
}

export const handleDialogError = (): void => {
  recoverFromDialogError()
  requestAnimationFrame(focusActivePane)
}

export const panelActions: WorkspacePanelActions = {
  selectWorkspace: (workspaceId) => useSessionStore.getState().selectWorkspace(workspaceId),
  toggleWorkspace: (workspaceId) => useSessionStore.getState().toggleWorkspace(workspaceId),
  startRenameWorkspace: handleStartRenameFromPanel,
  commitRenameWorkspace: handleCommitRename,
  cancelRenameWorkspace: finishRename,
  closeWorkspace: closeWorkspaceKeepingText,
  openNotes: openWorkspaceNotes,
  newTabIn: handleNewTabIn,
  newBrowserIn: handleNewBrowserIn,
  collapseOthers: (workspaceId) => useSessionStore.getState().collapseOtherWorkspaces(workspaceId),
  moveWorkspace: (workspaceId, offset) => useSessionStore.getState().moveWorkspace(workspaceId, offset),
  moveWorkspaceTo: (workspaceId, beforeWorkspaceId, groupId) => useSessionStore.getState().moveWorkspaceTo(workspaceId, beforeWorkspaceId, groupId),
  toggleGroup: (groupId) => useSessionStore.getState().toggleGroup(groupId),
  startRenameGroup: (groupId) => useUiStore.getState().startRenamingGroup(groupId),
  commitRenameGroup: handleCommitGroupRename,
  cancelRenameGroup: finishGroupRename,
  newWorkspaceInGroup: handleNewWorkspaceInGroup,
  createGroupWith: createGroupAndRename,
  joinGroup: (workspaceId, groupId) => useSessionStore.getState().joinGroup(workspaceId, groupId),
  leaveGroup: (workspaceId) => useSessionStore.getState().leaveGroup(workspaceId),
  dissolveGroup: (groupId) => useSessionStore.getState().dissolveGroup(groupId),
  moveGroup: (groupId, offset) => useSessionStore.getState().moveGroup(groupId, offset),
  moveGroupBefore: (groupId, beforeWorkspaceId) => useSessionStore.getState().moveGroupBefore(groupId, beforeWorkspaceId),
  closeGroup: closeGroupKeepingText,
  openGroupColor: openGroupColorDialog,
  shiftTab: (tabId, offset) => useSessionStore.getState().shiftTab(tabId, offset),
  duplicateTab: duplicateTabKeepingLayout,
  selectTab: handleSelectTab,
  startRenameTab: (tabId) => useUiStore.getState().startRenamingTab(tabId, RenameOrigin.Panel),
  commitRenameTab: handleCommitTabRename,
  cancelRenameTab: finishTabRename,
  closeTab: closeTabKeepingText,
  moveTab: (tabId, workspaceId, beforeTabId) => useSessionStore.getState().moveTab(tabId, workspaceId, beforeTabId),
  joinPane: handleJoinPane,
  newWorkspace: handleNewWorkspace,
  openProjects: handleOpenProjects,
  toggleSidebar: handleToggleSidebar,
}
