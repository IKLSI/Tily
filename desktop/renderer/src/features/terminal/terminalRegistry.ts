import { Terminal, type ITheme } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { Unicode11Addon } from '@xterm/addon-unicode11'
import { ClipboardAddon } from '@xterm/addon-clipboard'
import { SerializeAddon } from '@xterm/addon-serialize'
import { SearchAddon } from '@xterm/addon-search'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { bridge } from '../../bridge/bridge'
import type { ExportedTerminal } from '../../bridge/windowMessages'
import { DEFAULT_FONT_FAMILY, DEFAULT_FONT_SIZE, fontStack } from '../../model/appearance'
import type { Pane } from '../../model/session'
import { Renderer, type TerminalHandle } from './terminalHandle'
import { cacheStableLines, forgetChunks, snapshotOf } from './terminalSnapshot'
import { showWithGpu } from './webglPool'
import { currentPane } from '../../stores/sessionSelectors'
import { COMMAND_DONE_OSC, receiveCommandDone } from './commandNotices'
import { trackCommandOutput } from './commandOutput'
import { registerFileLinks } from './fileLinks'
import { dropPendingResize, queueResize, sendPendingResize } from './terminalResize'
import { WriteOnlyClipboardProvider } from './writeOnlyClipboard'

const ACK_THRESHOLD = 256 * 1024
const STABLE_CHUNK_LINES = 1000
const SNAPSHOT_SCROLLBACK_LINES = 2000
const DEFAULT_SCROLLBACK_LINES = 1000
const SCROLL_SENSITIVITY = 2
const NEWLINE = String.fromCharCode(13, 10)
const ERASE_SCROLLBACK = '\x1b[3J'
const CURSOR_HOME = '\x1b[H'

export enum RestoreKind {
  Tab = 'tab',
  Session = 'session',
}

const RESTORE_SEPARATORS: Record<RestoreKind, string> = {
  [RestoreKind.Tab]: '\r\n\x1b[2m── Onglet rouvert : ancien texte ci-dessus, nouveau terminal ci-dessous ──\x1b[0m\r\n',
  [RestoreKind.Session]: '\r\n\x1b[2m── Session restaurée — nouvelle session : ancien texte ci-dessus, aucun processus n’a été relancé ──\x1b[0m\r\n',
}
const LINK_PATTERN = /(?:https?|HTTPS?|file|FILE):\/{2,3}[^\s"'!*(){}|\\^<>`]*[^\s"':,.!?{}|\\^~[\]`()<>]/

const handles = new Map<string, TerminalHandle>()
const primedText = new Map<string, { text: string; kind: RestoreKind }>()
const initialCommands = new Map<string, string>()
let scrollbackLines = DEFAULT_SCROLLBACK_LINES
let fontSize = DEFAULT_FONT_SIZE
let fontFamily: string = DEFAULT_FONT_FAMILY
let theme: ITheme = {
  background: '#121416',
  foreground: '#cdd1cd',
  cursor: '#8fb39f',
  selectionBackground: '#7a9f8b40',
  scrollbarSliderBackground: '#3d4346',
  scrollbarSliderHoverBackground: '#555e61',
  scrollbarSliderActiveBackground: '#555e61',
}

const start = (handle: TerminalHandle, pane: Pane): void => {
  handle.started = true
  const command = initialCommands.get(pane.id)
  initialCommands.delete(pane.id)
  bridge.send({ type: 'terminal.create', pane: pane.id, shell: pane.shell, cwd: pane.path, cols: handle.terminal.cols, rows: handle.terminal.rows, command })
}

const resyncViewportScroll = (terminal: Terminal): void => {
  const line = terminal.buffer.active.viewportY
  terminal.scrollToTop()
  terminal.scrollToLine(line)
}

const currentPath = (pane: Pane): string => currentPane(pane.id)?.path ?? pane.path

const openLinkOnCtrlClick = (event: MouseEvent, url: string): void => {
  if (event.ctrlKey) {
    bridge.send({ type: 'link.open', url })
  }
}

const createHandle = (pane: Pane): TerminalHandle => {
  const terminal = new Terminal({
    allowProposedApi: true,
    cursorBlink: true,
    fontFamily: fontStack(fontFamily),
    fontSize,
    scrollback: scrollbackLines,
    scrollSensitivity: SCROLL_SENSITIVITY,
    theme,
    linkHandler: { activate: openLinkOnCtrlClick, allowNonHttpProtocols: true },
  })
  const fit = new FitAddon()
  const serializer = new SerializeAddon()
  const search = new SearchAddon()
  terminal.loadAddon(fit)
  terminal.loadAddon(serializer)
  terminal.loadAddon(search)
  terminal.loadAddon(new Unicode11Addon())
  terminal.loadAddon(new ClipboardAddon(undefined, new WriteOnlyClipboardProvider()))
  terminal.loadAddon(new WebLinksAddon(openLinkOnCtrlClick, { urlRegex: LINK_PATTERN }))
  terminal.unicode.activeVersion = '11'
  const handle: TerminalHandle = { paneId: pane.id, terminal, fit, serializer, search, renderer: Renderer.Dom, shownAt: 0, started: false, unackedChars: 0, dirty: true, chunks: [] }
  terminal.onData((data) => bridge.send({ type: 'terminal.input', pane: pane.id, data }))
  terminal.parser.registerOscHandler(COMMAND_DONE_OSC, (data) => {
    receiveCommandDone(pane.id, data)
    return true
  })
  trackCommandOutput(terminal, () => currentPath(pane))
  registerFileLinks(terminal, pane.id)
  terminal.buffer.onBufferChange(() => forgetChunks(handle))
  terminal.onResize(({ cols, rows }) => {
    forgetChunks(handle)
    if (handle.started) {
      queueResize(handle, cols, rows)
    }
  })
  terminal.attachCustomKeyEventHandler((event) => handle.keyHandler?.(event) ?? true)
  return handle
}

export const terminalRegistry = {
  configure(linesPerPane: number): void {
    scrollbackLines = linesPerPane
  },

  fontSize(): number {
    return fontSize
  },

  setFontSize(size: number): void {
    if (size === fontSize) {
      return
    }
    fontSize = size
    handles.forEach((handle) => {
      handle.terminal.options.fontSize = size
      if (handle.terminal.element?.isConnected) {
        handle.fit.fit()
      }
    })
  },

  currentTheme(): ITheme {
    return theme
  },

  setTheme(next: ITheme): void {
    theme = next
    handles.forEach((handle) => {
      handle.terminal.options.theme = theme
    })
  },

  setFontFamily(family: string): void {
    if (family === fontFamily) {
      return
    }
    fontFamily = family
    const applyFontFamily = () => {
      handles.forEach((handle) => {
        handle.terminal.options.fontFamily = fontStack(fontFamily)
        if (handle.terminal.element?.isConnected) {
          handle.fit.fit()
        }
      })
    }
    void document.fonts.load(`${fontSize}px "${family}"`).then(applyFontFamily, (error) => {
      console.error(`Chargement de la police ${family} impossible :`, error)
      applyFontFamily()
    })
  },

  get(paneId: string): TerminalHandle | undefined {
    return handles.get(paneId)
  },

  attach(pane: Pane, element: HTMLElement): TerminalHandle {
    let handle = handles.get(pane.id)
    if (!handle) {
      handle = createHandle(pane)
      handles.set(pane.id, handle)
    }
    if (!handle.terminal.element) {
      handle.terminal.open(element)
    } else if (handle.terminal.element.parentElement !== element) {
      element.appendChild(handle.terminal.element)
      resyncViewportScroll(handle.terminal)
    }
    showWithGpu(handle, handles.values())
    handle.fit.fit()
    if (!handle.started) {
      const restored = primedText.get(pane.id)
      if (restored !== undefined) {
        primedText.delete(pane.id)
        handle.terminal.write(restored.text + RESTORE_SEPARATORS[restored.kind] + NEWLINE.repeat(handle.terminal.rows) + CURSOR_HOME)
      }
      start(handle, pane)
    }
    return handle
  },

  restart(pane: Pane): void {
    const handle = handles.get(pane.id)
    if (handle) {
      handle.terminal.write(NEWLINE)
      start(handle, pane)
    }
  },

  write(paneId: string, data: string): void {
    const handle = handles.get(paneId)
    if (!handle) {
      return
    }
    handle.unackedChars += data.length
    handle.dirty = true
    handle.terminal.write(data, () => {
      if (handle.unackedChars >= ACK_THRESHOLD) {
        bridge.send({ type: 'terminal.ack', pane: paneId, chars: handle.unackedChars })
        handle.unackedChars = 0
      }
    })
  },

  snapshot(paneIds: string[]): Record<string, string> {
    const text: Record<string, string> = {}
    for (const paneId of paneIds) {
      const handle = handles.get(paneId)
      if (handle) {
        text[paneId] = handle.serializer.serialize({ scrollback: SNAPSHOT_SCROLLBACK_LINES, excludeModes: true })
      }
    }
    return text
  },

  flushedSnapshot(paneIds: string[]): Promise<Record<string, string>> {
    const pending = paneIds.map((paneId) => handles.get(paneId)).filter((handle): handle is TerminalHandle => handle !== undefined)
    return Promise.all(pending.map((handle) => new Promise<void>((resolve) => handle.terminal.write('', resolve)))).then(() => this.snapshot(paneIds))
  },

  dirtyPaneIds(): string[] {
    return [...handles.values()].filter((handle) => handle.dirty).map((handle) => handle.paneId)
  },

  cacheStableText(paneId: string): boolean {
    const handle = handles.get(paneId)
    return handle ? cacheStableLines(handle, STABLE_CHUNK_LINES, scrollbackLines) : false
  },

  takeSnapshot(paneId: string): string | undefined {
    const handle = handles.get(paneId)
    if (!handle) {
      return undefined
    }
    handle.dirty = false
    return snapshotOf(handle, scrollbackLines)
  },

  markAllDirty(): void {
    for (const handle of handles.values()) {
      handle.dirty = true
    }
  },

  unsavedPrimedText(): Record<string, string> {
    return Object.fromEntries([...primedText].filter(([, primed]) => primed.kind === RestoreKind.Tab).map(([paneId, primed]) => [paneId, primed.text]))
  },

  runAtStart(paneId: string, command: string): void {
    initialCommands.set(paneId, command)
  },
  prime(paneId: string, text: string, kind: RestoreKind = RestoreKind.Tab): void {
    primedText.set(paneId, { text, kind })
  },

  clearScrollback(paneId: string): void {
    const handle = handles.get(paneId)
    if (!handle) {
      return
    }
    handle.terminal.write(ERASE_SCROLLBACK, () => {
      forgetChunks(handle)
      handle.dirty = true
    })
  },

  markExited(paneId: string, code: number): void {
    handles.get(paneId)?.terminal.write(`\r\n\x1b[31m[processus terminé, code ${code}]\x1b[0m\r\n`)
  },

  dispose(paneId: string): void {
    const handle = handles.get(paneId)
    if (!handle) {
      return
    }
    sendPendingResize(handle)
    bridge.send({ type: 'terminal.close', pane: paneId })
    handle.terminal.dispose()
    handles.delete(paneId)
  },

  exportTerminal(paneId: string): Promise<ExportedTerminal | null> {
    const handle = handles.get(paneId)
    if (!handle) {
      return Promise.resolve(null)
    }
    const { terminal } = handle
    sendPendingResize(handle)
    return new Promise((resolve) => {
      terminal.write('', () => {
        if (handle.unackedChars > 0) {
          bridge.send({ type: 'terminal.ack', pane: paneId, chars: handle.unackedChars })
          handle.unackedChars = 0
        }
        resolve({ snapshot: handle.serializer.serialize({ scrollback: scrollbackLines }), cols: terminal.cols, rows: terminal.rows })
      })
    })
  },

  release(paneId: string): void {
    const handle = handles.get(paneId)
    if (!handle) {
      return
    }
    forgetChunks(handle)
    dropPendingResize(handle)
    handle.terminal.dispose()
    handles.delete(paneId)
  },

  adopt(pane: Pane, exported: ExportedTerminal): void {
    if (handles.has(pane.id)) {
      return
    }
    const handle = createHandle(pane)
    handles.set(pane.id, handle)
    handle.terminal.resize(exported.cols, exported.rows)
    handle.terminal.write(exported.snapshot)
    handle.started = true
  },

  disposeMissing(livePaneIds: Set<string>): boolean {
    for (const pending of [primedText, initialCommands]) {
      for (const paneId of [...pending.keys()]) {
        if (!livePaneIds.has(paneId)) {
          pending.delete(paneId)
        }
      }
    }
    let removed = false
    for (const paneId of [...handles.keys()]) {
      if (!livePaneIds.has(paneId)) {
        terminalRegistry.dispose(paneId)
        removed = true
      }
    }
    return removed
  },
}
