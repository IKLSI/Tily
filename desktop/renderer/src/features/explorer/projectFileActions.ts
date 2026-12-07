import { bridge } from '../../bridge/bridge'
import type { HostMessageOf } from '../../bridge/messages'
import { activePane, folderName, RightPanelView } from '../../model/session'
import { openPanelView, revealInFileTree } from '../right-panel/rightPanel'
import { openPreview } from '../preview/previewActions'
import { useFilePickerStore } from './filePickerStore'
import { useHostStore } from '../../stores/hostStore'
import { currentTab } from '../../stores/sessionSelectors'
import { focusActivePane, insertPathInActivePane } from './fileExplorerActions'

const SLASH = '/'

const fullPath = (root: string, relative: string): string => (root.endsWith(SLASH) ? `${root}${relative}` : `${root}${SLASH}${relative}`)

export const openFilePicker = (): void => {
  const tab = currentTab()
  if (!tab) {
    return
  }
  const folder = activePane(tab).path
  useFilePickerStore.getState().open(folder)
  bridge.send({ type: 'files.search', path: folder })
}

export const closeFilePicker = (): void => {
  useFilePickerStore.getState().close()
  focusActivePane()
}

export const openProjectFile = (root: string, relative: string): void => {
  const path = fullPath(root, relative)
  useFilePickerStore.getState().remember(root, relative)
  useFilePickerStore.getState().close()
  bridge.send({ type: 'files.open', path })
  useHostStore.getState().setStatus(`Ouverture dans l’éditeur : ${folderName(path)}`)
  focusActivePane()
}

export const previewProjectFile = (root: string, relative: string): void => {
  useFilePickerStore.getState().remember(root, relative)
  useFilePickerStore.getState().close()
  openPanelView(RightPanelView.Files)
  openPreview(fullPath(root, relative))
}

export const insertProjectFilePath = (root: string, relative: string): void => {
  useFilePickerStore.getState().remember(root, relative)
  useFilePickerStore.getState().close()
  insertPathInActivePane(fullPath(root, relative))
  focusActivePane()
}

export const revealProjectFile = (root: string, relative: string): void => {
  useFilePickerStore.getState().remember(root, relative)
  useFilePickerStore.getState().close()
  if (!revealInFileTree(fullPath(root, relative))) {
    focusActivePane()
  }
}

export const receiveProjectFiles = (message: HostMessageOf<'files.searched'>): void =>
  useFilePickerStore.getState().receive(message.path, { root: message.root, files: message.files, changed: message.changed, truncated: message.truncated, error: message.error ?? null })
