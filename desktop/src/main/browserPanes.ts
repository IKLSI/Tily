import { session, WebContentsView, type BrowserWindow, type Rectangle, type WebContents } from 'electron'
import { manageDownloads } from './browserDownloads'
import { isFiniteNumber, isRecord } from './messageGuards'

const PARTITION = 'persist:browser'
const AGENT_PARTITION_PREFIX = 'agent-'
const PROTOCOL_VERSION = '1.3'
const KEY_BINDING = '__tilyKey'
const ABORTED = -3
const SNAPSHOT_QUALITY = 75
const BACKGROUND = '#ffffff'
const BLANK = 'about:blank'
const HIDDEN_SLEEP_DELAY_MS = 30_000
const POPUP_FEATURES = /(^|,)\s*(width|height|left|top)\s*=/i
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'file:'])
const ALLOWED_PERMISSIONS = new Set(['clipboard-sanitized-write'])
const FORWARDED_CDP_EVENTS = new Set([
  'Runtime.bindingCalled',
  'Runtime.consoleAPICalled',
  'Runtime.exceptionThrown',
  'Log.entryAdded',
  'Network.requestWillBeSent',
  'Network.responseReceived',
  'Network.loadingFinished',
  'Network.loadingFailed',
])

const restrictPermissions = (partition: string): void => {
  const browserSession = session.fromPartition(partition)
  browserSession.setPermissionRequestHandler((_contents, permission, callback) => callback(ALLOWED_PERMISSIONS.has(permission)))
  browserSession.setPermissionCheckHandler((_contents, permission) => ALLOWED_PERMISSIONS.has(permission))
}

const restrictedPartitions = new Set<string>()

const restrictPartition = (partition: string, isolated: boolean): void => {
  if (restrictedPartitions.has(partition)) {
    return
  }

  restrictedPartitions.add(partition)
  restrictPermissions(partition)
  manageDownloads(partition, !isolated)
}

const isAllowedAddress = (url: string): boolean => {
  if (url === BLANK) {
    return true
  }

  try {
    return ALLOWED_PROTOCOLS.has(new URL(url).protocol)
  } catch {
    return false
  }
}

const readBounds = (args: Record<string, unknown>): Rectangle => {
  const { x, y, width, height } = args
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(width) || !isFiniteNumber(height)) {
    throw new Error('dimensions de la vue invalides')
  }

  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }
}

const readText = (args: Record<string, unknown>, name: string, label: string): string => {
  const value = args[name]
  if (typeof value !== 'string') {
    throw new Error(`${label} invalide`)
  }

  return value
}

export interface BrowserCall {
  id: number
  operation: string
  pane: string
  arguments?: Record<string, unknown> | null
}

type BrowserEmit = (pane: string, kind: string, details?: Record<string, unknown>) => void

export class BrowserPanes {
  private readonly views = new Map<string, WebContentsView>()
  private readonly hiddenPanes = new Set<string>()
  private readonly sleepTimers = new Map<string, ReturnType<typeof setTimeout>>()

  constructor(
    private readonly window: BrowserWindow,
    private readonly emit: BrowserEmit,
  ) {
    restrictPermissions(PARTITION)
  }

  async call(request: BrowserCall): Promise<unknown> {
    const args = request.arguments ?? {}
    if (request.operation === 'create') {
      await this.create(request.pane, args.isolated === true)
      return null
    }

    const view = this.views.get(request.pane)
    if (!view) {
      throw new Error('vue introuvable')
    }

    const contents = view.webContents
    if (request.operation !== 'layout' && request.operation !== 'close') {
      this.wake(request.pane, view)
    }
    switch (request.operation) {
      case 'layout': {
        const visible = Boolean(args.visible)
        view.setBounds(readBounds(args))
        view.setVisible(visible)
        if (visible) {
          this.hiddenPanes.delete(request.pane)
          this.wake(request.pane, view)
        } else {
          this.hiddenPanes.add(request.pane)
          this.armSleep(request.pane, view)
        }
        return null
      }
      case 'navigate': {
        const url = readText(args, 'url', 'adresse')
        if (!isAllowedAddress(url)) {
          throw new Error(`adresse non autorisée : ${url}`)
        }

        contents.loadURL(url).catch(() => undefined)
        return null
      }
      case 'back':
        if (contents.navigationHistory.canGoBack()) {
          contents.navigationHistory.goBack()
        }
        return null
      case 'reload':
        contents.reload()
        return null
      case 'devtools':
        contents.openDevTools({ mode: 'detach' })
        return null
      case 'focus':
        contents.focus()
        return null
      case 'close':
        this.close(request.pane)
        return null
      case 'cdp':
        return contents.debugger.sendCommand(readText(args, 'method', 'méthode CDP'), isRecord(args.params) ? args.params : {})
      case 'snapshot':
        return `data:image/jpeg;base64,${(await contents.capturePage()).toJPEG(SNAPSHOT_QUALITY).toString('base64')}`
      default:
        throw new Error(`opération inconnue : ${request.operation}`)
    }
  }

  processIds(): number[] {
    return Array.from(this.views.values()).map((view) => view.webContents.getOSProcessId())
  }

  closeAll(): void {
    Array.from(this.views.keys()).forEach((pane) => this.close(pane))
  }

  private armSleep(pane: string, view: WebContentsView): void {
    if (this.sleepTimers.has(pane)) {
      return
    }

    this.sleepTimers.set(
      pane,
      setTimeout(() => {
        this.sleepTimers.delete(pane)
        if (!view.webContents.isDestroyed()) {
          view.webContents.setAudioMuted(true)
          view.webContents.setBackgroundThrottling(true)
        }
      }, HIDDEN_SLEEP_DELAY_MS),
    )
  }

  private wake(pane: string, view: WebContentsView): void {
    clearTimeout(this.sleepTimers.get(pane))
    this.sleepTimers.delete(pane)
    if (!view.webContents.isDestroyed()) {
      view.webContents.setAudioMuted(false)
      view.webContents.setBackgroundThrottling(false)
    }
    if (this.hiddenPanes.has(pane)) {
      this.armSleep(pane, view)
    }
  }

  private async create(pane: string, isolated: boolean): Promise<void> {
    if (this.views.has(pane)) {
      return
    }

    const partition = isolated ? `${AGENT_PARTITION_PREFIX}${pane}` : PARTITION
    restrictPartition(partition, isolated)
    const view = new WebContentsView({ webPreferences: { partition, sandbox: true, contextIsolation: true } })
    view.setBackgroundColor(BACKGROUND)
    view.setVisible(false)
    view.webContents.setBackgroundThrottling(false)
    this.window.contentView.addChildView(view)
    this.views.set(pane, view)
    this.observe(pane, view.webContents)
    view.webContents.debugger.attach(PROTOCOL_VERSION)
    await view.webContents.loadURL(BLANK).catch(() => undefined)
  }

  private observe(pane: string, contents: WebContents): void {
    const state = (): void =>
      this.emit(pane, 'state', {
        url: contents.getURL(),
        title: contents.getTitle(),
        canGoBack: contents.navigationHistory.canGoBack(),
        canGoForward: contents.navigationHistory.canGoForward(),
      })

    contents.on('did-start-navigation', (event) => {
      if (event.isMainFrame && !event.isSameDocument) {
        this.emit(pane, 'started')
      }
    })
    contents.on('did-navigate', (_event, _url, status) => {
      this.emit(pane, 'navigated', { status })
      state()
    })
    contents.on('did-navigate-in-page', state)
    contents.on('page-title-updated', state)
    contents.on('did-finish-load', () => {
      state()
      this.emit(pane, 'finished', { success: true })
    })
    contents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
      if (isMainFrame && code !== ABORTED) {
        state()
        this.emit(pane, 'finished', { success: false, error: description })
      }
    })
    contents.on('focus', () => this.emit(pane, 'focused'))
    contents.debugger.on('message', (_event, method, params) => {
      if (method === 'Runtime.bindingCalled' && params?.name === KEY_BINDING) {
        this.window.webContents.focus()
      }

      if (FORWARDED_CDP_EVENTS.has(method)) {
        this.emit(pane, 'cdp', { method, params })
      }
    })
    this.guard(pane, contents)
  }

  private guard(pane: string, contents: WebContents): void {
    const refuseDisallowed = (event: { url: string; preventDefault: () => void }) => {
      if (!isAllowedAddress(event.url)) {
        event.preventDefault()
      }
    }
    contents.on('will-navigate', refuseDisallowed)
    contents.on('will-redirect', refuseDisallowed)
    contents.setWindowOpenHandler(({ url, features }) => {
      if (!isAllowedAddress(url)) {
        return { action: 'deny' }
      }

      if (POPUP_FEATURES.test(features)) {
        return { action: 'allow' }
      }

      this.emit(pane, 'newPane', { url })
      return { action: 'deny' }
    })
    contents.on('did-create-window', (popup) => this.guard(pane, popup.webContents))
  }

  private close(pane: string): void {
    const view = this.views.get(pane)
    if (!view) {
      return
    }

    this.views.delete(pane)
    this.hiddenPanes.delete(pane)
    clearTimeout(this.sleepTimers.get(pane))
    this.sleepTimers.delete(pane)
    if (!this.window.isDestroyed()) {
      this.window.contentView.removeChildView(view)
    }

    if (view.webContents.isDestroyed()) {
      return
    }

    if (view.webContents.debugger.isAttached()) {
      view.webContents.debugger.detach()
    }

    view.webContents.close()
  }
}
