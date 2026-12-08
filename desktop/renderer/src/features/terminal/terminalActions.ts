import type { Terminal } from '@xterm/xterm'
import { longestWaitingFirst, waitingPanes } from '../agents/agentSummary'
import { focusBrowser, isBrowserStarted } from '../browser/browserLayer'
import { activeTab, activeWorkspace, RightPanelView } from '../../model/session'
import { useAgentStore } from '../agents/agentStore'
import { useGitStore } from '../git/gitStore'
import { usePaneStore } from './paneStore'
import { usePasteStore } from './pasteStore'
import { useSessionStore } from '../../stores/sessionStore'
import { currentTab } from '../../stores/sessionSelectors'
import { copyToClipboard } from '../../stores/clipboard'
import { ALTERNATE_BUFFER, CommandDirection, lastCommandOutput, scrollToCommand } from './commandOutput'
import { terminalRegistry } from './terminalRegistry'

const NO_MOUSE_TRACKING = 'none'
const OVERLAY_DEFAULT_SELECTOR = '[data-overlay-default]'
const TABBABLE = 0
const UNTABBABLE = -1
const VIEWPORT_SELECTOR = '.xterm-viewport'
const TAB_INDEX_ATTRIBUTE = 'tabindex'
const AGENT_LINE_BREAK = '\x1b\r'
const RUN_KEY = '\r'

const PASTED_LINE_BREAK = /\r\n|\r|\n/
const TRAILING_LINE_BREAK = /(\r\n|\r|\n)$/

const pasteGuarded = (paneId: string, terminal: Terminal, text: string): void => {
  const lines = text.replace(TRAILING_LINE_BREAK, '').split(PASTED_LINE_BREAK)
  if (lines.length > 1 && !terminal.modes.bracketedPasteMode) {
    usePasteStore.getState().ask({ paneId, text, lines })
  } else {
    terminal.paste(text)
  }
}

export const confirmPaste = (): void => {
  const { request, clear } = usePasteStore.getState()
  clear()
  if (request) {
    terminalRegistry.get(request.paneId)?.terminal.paste(request.text)
    focusPane(request.paneId)
  }
}

export const cancelPaste = (): void => {
  const { request, clear } = usePasteStore.getState()
  clear()
  if (request) {
    focusPane(request.paneId)
  }
}

export const copyLastCommandOutput = (paneId: string): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (!terminal) {
    return
  }
  const output = lastCommandOutput(terminal)
  if ('failure' in output) {
    return
  }
  copyToClipboard(output.text)
}

export const scrollPaneToCommand = (paneId: string, direction: CommandDirection): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (terminal && !scrollToCommand(terminal, direction) && direction === CommandDirection.Previous) {
  }
}

export const clearPaneScrollback = (paneId: string): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (!terminal) {
    return
  }
  if (terminal.buffer.active.type === ALTERNATE_BUFFER) {
    return
  }
  terminalRegistry.clearScrollback(paneId)
}

export const isPaneOnAlternateScreen = (paneId: string): boolean => terminalRegistry.get(paneId)?.terminal.buffer.active.type === ALTERNATE_BUFFER

export const sendTextToActivePane = (text: string, execute = false): void => {
  const paneId = currentTab()?.active
  const terminal = paneId ? terminalRegistry.get(paneId)?.terminal : undefined
  if (text.trim().length === 0 || !paneId || !terminal || usePaneStore.getState().states[paneId] || (execute && PASTED_LINE_BREAK.test(text))) {
    return
  }
  if (execute) {
    focusPane(paneId)
    terminal.paste(text)
    terminal.input(RUN_KEY)
  } else {
    focusPane(paneId)
    pasteGuarded(paneId, terminal, text)
  }
}

export const hasPaneSelection = (paneId: string): boolean => terminalRegistry.get(paneId)?.terminal.hasSelection() ?? false

export const copyPaneSelection = (paneId: string): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (terminal?.hasSelection()) {
    void navigator.clipboard.writeText(terminal.getSelection()).catch(() => undefined)
    terminal.clearSelection()
  }
}

export const pasteTextIntoPane = (paneId: string, text: string): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (terminal && text.length > 0) {
    pasteGuarded(paneId, terminal, text)
  }
}

export const pasteIntoPane = (paneId: string): void => {
  void navigator.clipboard
    .readText()
    .then((text) => pasteTextIntoPane(paneId, text))
    .catch(() => undefined)
}

export const hasPaneAgent = (paneId: string): boolean => paneId in useAgentStore.getState().agents

export const insertAgentLineBreak = (paneId: string): void => terminalRegistry.get(paneId)?.terminal.input(AGENT_LINE_BREAK)

export const selectAllInPane = (paneId: string): void => terminalRegistry.get(paneId)?.terminal.selectAll()

export const isMouseTrackedByProgram = (paneId: string): boolean => (terminalRegistry.get(paneId)?.terminal.modes.mouseTrackingMode ?? NO_MOUSE_TRACKING) !== NO_MOUSE_TRACKING

const overlayDefaultOf = (paneId: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-pane-id="${CSS.escape(paneId)}"] ${OVERLAY_DEFAULT_SELECTOR}`)

export const focusPane = (paneId: string): void => {
  const overlayDefault = overlayDefaultOf(paneId)
  if (isBrowserStarted(paneId)) {
    focusBrowser(paneId)
  } else if (overlayDefault) {
    overlayDefault.focus()
  } else {
    terminalRegistry.get(paneId)?.terminal.focus()
  }
}

export const setPaneTerminalTabbable = (paneId: string, tabbable: boolean): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  const viewport = terminal?.element?.querySelector<HTMLElement>(VIEWPORT_SELECTOR)
  if (terminal?.textarea) {
    terminal.textarea.tabIndex = tabbable ? TABBABLE : UNTABBABLE
  }
  if (viewport && tabbable) {
    viewport.removeAttribute(TAB_INDEX_ATTRIBUTE)
  } else if (viewport) {
    viewport.tabIndex = UNTABBABLE
  }
}

export const insertIntoPane = (paneId: string, text: string): void => {
  const terminal = terminalRegistry.get(paneId)?.terminal
  if (terminal && text.length > 0) {
    useSessionStore.getState().selectPane(paneId)
    terminal.paste(text)
    terminal.focus()
  }
}

const activeTabShowsGit = (): boolean => {
  const tab = currentTab()
  return Boolean(tab?.explorer) && tab?.panel === RightPanelView.Git
}

export const joinPane = (paneId: string): void => {
  useAgentStore.getState().acknowledge(paneId)
  useSessionStore.getState().selectPane(paneId)
  if (activeTabShowsGit()) {
    useGitStore.getState().setGraphOpen(false)
  }
  focusPane(paneId)
}

export const joinNextWaitingPane = (): void => {
  const { session } = useSessionStore.getState()
  if (!session) {
    return
  }
  const { agents, since } = useAgentStore.getState()
  const ordered = longestWaitingFirst(waitingPanes(session, agents), since, Date.now()).map((pane) => pane.paneId)
  const workspace = activeWorkspace(session)
  const paneId = ordered[(ordered.indexOf(workspace ? activeTab(workspace).active : '') + 1) % ordered.length]
  if (paneId) {
    joinPane(paneId)
  }
}
