import { BrowserWindow, nativeTheme, type WebContents } from 'electron'
import { preloadScript, startUrl } from './paths'
import type { WindowRouter } from './windowRouter'

const MESSAGE_CHANNEL = 'tily:message'
const DARK_BACKGROUND = '#161719'
const LIGHT_BACKGROUND = '#fbfbfc'
const DETACHED_QUERY = '?detached=1'

export interface WindowManagerHooks {
  isQuitting: () => boolean
  attachContents: (contents: WebContents) => void
  onActiveChange: (active: boolean) => void
  onDetachedClosed: (id: number) => void
}

const createWindow = (detached: boolean): BrowserWindow =>
  new BrowserWindow({
    width: detached ? 1100 : 1480,
    height: detached ? 720 : 900,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? DARK_BACKGROUND : LIGHT_BACKGROUND,
    title: 'Tily',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 14 },
    webPreferences: { preload: preloadScript(), contextIsolation: true, sandbox: true, spellcheck: false },
  })

export class WindowManager {
  private main: BrowserWindow | null = null
  private readonly detachedWindows = new Map<number, BrowserWindow>()
  private readonly pendingReceives = new Map<number, string>()

  constructor(
    private readonly router: WindowRouter,
    private readonly hooks: WindowManagerHooks,
  ) {}

  get mainWindow(): BrowserWindow | null {
    return this.main
  }

  get detachedCount(): number {
    return this.detachedWindows.size
  }

  createMain(): BrowserWindow {
    const created = createWindow(false)
    this.main = created
    return created
  }

  windowOfContents(contentsId: number): BrowserWindow | undefined {
    return this.main && this.main.webContents.id === contentsId ? this.main : this.detachedWindows.get(contentsId)
  }

  send(target: BrowserWindow | undefined, json: string): void {
    if (target && !target.isDestroyed()) {
      target.webContents.send(MESSAGE_CHANNEL, json)
    }
  }

  sendToMain(json: string): void {
    if (this.main) {
      this.send(this.main, json)
    }
  }

  sendToDetached(windowId: number, json: string): void {
    this.send(this.detachedWindows.get(windowId), json)
  }

  sendToDetachedWindows(json: string): void {
    this.detachedWindows.forEach((detached) => this.send(detached, json))
  }

  sendToAll(json: string): void {
    this.sendToMain(json)
    this.sendToDetachedWindows(json)
  }

  reveal(target: BrowserWindow | null | undefined): void {
    if (target && !target.isDestroyed()) {
      if (target.isMinimized()) {
        target.restore()
      }

      target.show()
      target.focus()
    }
  }

  showMain(): void {
    this.reveal(this.main)
  }

  showWindowOfPane(pane: string): void {
    const owner = this.router.ownerOf(pane)
    this.reveal(owner === null ? this.main : this.detachedWindows.get(owner))
  }

  trackFocus(tracked: BrowserWindow): void {
    tracked.on('focus', () => this.hooks.onActiveChange(true))
    tracked.on('blur', () => this.hooks.onActiveChange(BrowserWindow.getFocusedWindow() !== null))
  }

  takePendingReceive(id: number): string | undefined {
    const pending = this.pendingReceives.get(id)
    this.pendingReceives.delete(id)
    return pending
  }

  destroyDetachedWindows(): void {
    this.router.reset()
    this.pendingReceives.clear()
    for (const detached of [...this.detachedWindows.values()]) {
      detached.destroy()
    }
    this.detachedWindows.clear()
  }

  openDetachedWindow(receiveJson: string): number {
    const created = createWindow(true)
    const id = created.webContents.id
    this.detachedWindows.set(id, created)
    this.pendingReceives.set(id, receiveJson)
    this.hooks.attachContents(created.webContents)
    this.trackFocus(created)
    created.on('close', (event) => {
      if (!this.hooks.isQuitting() && this.router.panesOf(id).length > 0) {
        event.preventDefault()
        this.send(created, JSON.stringify({ type: 'window.closeRequested' }))
      }
    })
    created.on('closed', () => {
      this.detachedWindows.delete(id)
      this.pendingReceives.delete(id)
      this.hooks.onDetachedClosed(id)
    })
    created.once('ready-to-show', () => created.show())
    void created.loadURL(`${startUrl()}${DETACHED_QUERY}`)
    return id
  }
}
