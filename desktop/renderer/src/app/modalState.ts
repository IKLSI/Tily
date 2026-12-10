import { useUiStore } from '../stores/uiStore'
import { useAppearanceStore } from '../stores/appearanceStore'
import { useExplorerStore } from '../features/explorer/explorerStore'
import { contentSearchOpen, useContentSearchStore } from '../features/explorer/contentSearchStore'
import { filePickerOpen, useFilePickerStore } from '../features/explorer/filePickerStore'
import { useGitStore } from '../features/git/gitStore'
import { commitPickerOpen, useCommitPickerStore } from '../features/git/commitPickerStore'
import { usePreviewStore } from '../features/preview/previewStore'
import { answerConsent, ConsentAnswer } from '../features/mcp/mcpConsent'
import { useMcpConsentStore } from '../features/mcp/mcpConsentStore'
import { cancelClose } from '../features/terminal/closeGuard'
import { usePasteStore } from '../features/terminal/pasteStore'
import { terminalSearchOpen, useTerminalSearchStore } from '../features/terminal/terminalSearchStore'
import { tabMergePickerOpen, useTabMergePickerStore } from '../features/terminal/tabMergePickerStore'
import { mergeRequestFormOpen, useMergeRequestFormStore } from '../features/forge/mergeRequestFormStore'
import { cloneDialogOpen, useCloneStore } from '../features/clone/cloneStore'
import { useUpdateStore } from '../features/updates/updateStore'
import { useWorktreeStore, worktreeModalOpen } from '../features/worktrees/worktreeStore'

interface ModalDialog {
  isOpen: () => boolean
  close: () => void
}

const closeWorktreeModals = (): void => {
  const worktrees = useWorktreeStore.getState()
  worktrees.setPicker(null)
  worktrees.setDraft(null)
  worktrees.setRemoval(null)
}

const MODAL_DIALOGS: ModalDialog[] = [
  { isOpen: () => useUiStore.getState().settingsOpen, close: () => useUiStore.getState().closeSettings() },
  { isOpen: () => useUiStore.getState().closeConfirmation !== null, close: cancelClose },
  { isOpen: () => useExplorerStore.getState().deleteRequest !== null, close: () => useExplorerStore.getState().cancelDelete() },
  { isOpen: () => useGitStore.getState().confirmation !== null, close: () => useGitStore.getState().confirm(null) },
  { isOpen: () => usePasteStore.getState().request !== null, close: () => usePasteStore.getState().clear() },
  { isOpen: () => useAppearanceStore.getState().colorTarget !== null, close: () => useAppearanceStore.getState().closeColorDialog() },
  { isOpen: () => useAppearanceStore.getState().groupColorId !== null, close: () => useAppearanceStore.getState().closeGroupColorDialog() },
  {
    isOpen: () => useMcpConsentStore.getState().queue.length > 0,
    close: () => useMcpConsentStore.getState().queue.forEach((request) => answerConsent(request.id, ConsentAnswer.Refused)),
  },
  { isOpen: worktreeModalOpen, close: closeWorktreeModals },
  {
    isOpen: cloneDialogOpen,
    close: () => {
      useCloneStore.getState().detachTasks()
      useCloneStore.getState().setDraft(null)
    },
  },
  { isOpen: mergeRequestFormOpen, close: () => useMergeRequestFormStore.getState().close() },
  { isOpen: filePickerOpen, close: () => useFilePickerStore.getState().close() },
  { isOpen: contentSearchOpen, close: () => useContentSearchStore.getState().close() },
  { isOpen: terminalSearchOpen, close: () => useTerminalSearchStore.getState().hide() },
  { isOpen: commitPickerOpen, close: () => useCommitPickerStore.getState().setOpen(false) },
  { isOpen: tabMergePickerOpen, close: () => useTabMergePickerStore.getState().setOpen(false) },
  { isOpen: () => useUpdateStore.getState().dialogOpen, close: () => useUpdateStore.getState().closeDialog() },
  { isOpen: () => usePreviewStore.getState().pendingAction !== null, close: () => usePreviewStore.getState().clearPending() },
]

export const confirmationOpen = (): boolean => MODAL_DIALOGS.some((dialog) => dialog.isOpen())

export const modalOpen = (): boolean => {
  const { paletteOpen, projectPickerOpen } = useUiStore.getState()
  return paletteOpen || projectPickerOpen || confirmationOpen()
}

export const closeModalDialogs = (): void => {
  const ui = useUiStore.getState()
  ui.closePalette()
  ui.closeProjectPicker()
  for (const dialog of MODAL_DIALOGS) {
    if (dialog.isOpen()) {
      dialog.close()
    }
  }
}
