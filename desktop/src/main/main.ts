import { app, BrowserWindow, dialog, ipcMain, nativeTheme } from 'electron'
import { Backend } from './backend'
import { BrowserPanes } from './browserPanes'
import { ElectronActivity } from './electronActivity'
import { pickPath, pickPreferencesToExport, pickPreferencesToImport } from './dialogs'
import { buildMenu } from './menu'
import { isBrowserCall, isFiniteNumber, isNotifyRequest, isRecord, isWebMessage, readPickRequest, readPreviewUrl, readResourceResult, type WebMessage } from './messageGuards'
import { NavigationGuard } from './navigationGuard'
import { bounceDock, Notifier } from './notifications'
import { backendExecutable, preloadScript, startUrl, rendererRoot } from './paths'
import { PreviewResources, registerAppScheme, serveApplication } from './protocols'
import { resolveEnvironment } from './shellEnvironment'
import { WindowRouter } from './windowRouter'

const SEND_CHANNEL = 'tily:send'
const MESSAGE_CHANNEL = 'tily:message'
const SHELL_PREFIX = '{"type":"host.'
const PREVIEW_LOADED_PREFIX = '{"type":"preview.loaded"'
const DARK_BACKGROUND = '#161719'
const LIGHT_BACKGROUND = '#fbfbfc'
const RESTART_DELAY_MS = 1_000
const RESTART_WINDOW_MS = 60_000
const MAX_RESTARTS = 3
const ALLOWED_PERMISSIONS = new Set(['clipboard-read', 'clipboard-sanitized-write'])
const DETACHED_QUERY = '?detached=1'
const HELLO_PREFIX = '{"type":"app.hello"'
const WEB_MESSAGE_TYPES = new Set(['app.ready', 'session.save', 'text.save', 'settings.get', 'settings.save', 'appearance.fontSize', 'appearance.projects', 'appearance.preview', 'appearance.projectColor', 'link.open', 'window.close', 'window.closeCancel'])
const WEB_MESSAGE_PREFIXES = ['attention.', 'agents.', 'mcp.', 'terminal.', 'projects.', 'context.', 'files.', 'preview.', 'git.', 'worktrees.', 'forge.', 'update.', 'browser.', 'activity.']

interface ShellMessage {
  type: string
  [key: string]: unknown
}

let window: BrowserWindow | null = null
const detachedWindows = new Map<number, BrowserWindow>()
const pendingReceives = new Map<number, string>()
const router = new WindowRouter()
let helloLine: string | null = null
let backend: Backend | null = null
let quitting = false
let restartTimer: NodeJS.Timeout | null = null
const restartTimes: number[] = []

const canRestart = (): boolean => {
  const now = Date.now()
  const recentRestarts = restartTimes.filter((time) => now - time < RESTART_WINDOW_MS)
  restartTimes.splice(0, restartTimes.length, ...recentRestarts)
  if (restartTimes.length >= MAX_RESTARTS) {
    return false
  }

  restartTimes.push(now)
  return true
}

const cancelRestart = (): void => {
  if (restartTimer) {
    clearTimeout(restartTimer)
    restartTimer = null
  }
}

registerAppScheme()

const sendToWeb = (json: string): void => {
  if (window && !window.isDestroyed()) {
    window.webContents.send(MESSAGE_CHANNEL, json)
  }
}

const parseHostLine = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch (error) {
    console.error('Message illisible de l’hôte ignoré :', error)
    return null
  }
}

const sendToWindow = (target: BrowserWindow | undefined, json: string): void => {
  if (target && !target.isDestroyed()) {
    target.webContents.send(MESSAGE_CHANNEL, json)
  }
}

const reveal = (target: BrowserWindow | null | undefined): void => {
  if (target && !target.isDestroyed()) {
    if (target.isMinimized()) {
      target.restore()
    }

    target.show()
    target.focus()
  }
}

const withoutSession = (line: string): string | null => {
  const message = parseHostLine(line)
  return isRecord(message) ? JSON.stringify({ ...message, session: null, text: {} }) : null
}

const showWindow = (): void => reveal(window)

const showWindowOfPane = (pane: string): void => {
  const owner = router.ownerOf(pane)
  reveal(owner === null ? window : detachedWindows.get(owner))
}

const destroyDetachedWindows = (): void => {
  router.reset()
  pendingReceives.clear()
  for (const detached of [...detachedWindows.values()]) {
    detached.destroy()
  }
  detachedWindows.clear()
}

const CLOSE_ATTACH_TIMEOUT_MS = 3_000
let closeTimer: NodeJS.Timeout | null = null

const sendCloseRequest = (): void => {
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
  backend?.send({ type: 'host.closeRequested' })
}

const requestHostClose = (): void => {
  if (closeTimer) {
    return
  }
  if (detachedWindows.size === 0) {
    sendCloseRequest()
    return
  }
  detachedWindows.forEach((detached) => sendToWindow(detached, JSON.stringify({ type: 'window.closeRequested' })))
  closeTimer = setTimeout(sendCloseRequest, CLOSE_ATTACH_TIMEOUT_MS)
}

const quit = (): void => {
  quitting = true
  cancelRestart()
  destroyDetachedWindows()
  window?.destroy()
}

const createWindow = (detached = false): BrowserWindow =>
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

const start = async (): Promise<void> => {
  buildMenu()
  const environment = { ...(await resolveEnvironment()), TILY_APP_PID: String(process.pid) }
  const target = createWindow()
  window = target
  const notifier = new Notifier((pane) => {
    showWindowOfPane(pane)
    backend?.send({ type: 'host.notificationClicked', pane })
  })
  const resources = new PreviewResources((id, url) => backend?.send({ type: 'host.resource', id, url }))
  const guard = new NavigationGuard(startUrl(), (url) => backend?.send({ type: 'host.previewNavigate', url }))
  const browsers = new BrowserPanes(target, (pane, kind, details) => backend?.send({ type: 'host.browserEvent', pane, kind, ...details }))
  const electronActivity = new ElectronActivity(() => target.webContents.getOSProcessId(), () => browsers.processIds(), sendToWeb)

  const handleBrowserCall = (message: ShellMessage): void => {
    if (!isBrowserCall(message)) {
      console.error('Appel du navigateur invalide ignoré.')
      if (isFiniteNumber(message.id)) {
        backend?.send({ type: 'host.browserResult', id: message.id, error: 'appel du navigateur invalide' })
      }
      return
    }

    browsers
      .call(message)
      .then((result) => backend?.send({ type: 'host.browserResult', id: message.id, result: result ?? null }))
      .catch((error: unknown) => backend?.send({ type: 'host.browserResult', id: message.id, error: error instanceof Error ? error.message : String(error) }))
  }

  const handleShellMessage = (message: ShellMessage): void => {
    switch (message.type) {
      case 'host.quit':
        browsers.closeAll()
        quit()
        break
      case 'host.notify':
        if (isNotifyRequest(message)) {
          notifier.notify(message)
        } else {
          console.error('Notification de l’hôte invalide ignorée.')
        }
        break
      case 'host.bounce':
        bounceDock()
        break
      case 'host.resourceResult': {
        const answer = readResourceResult(message)
        if (answer) {
          resources.answer(answer.id, answer)
        } else {
          console.error('Réponse de ressource de l’hôte invalide ignorée.')
        }
        break
      }
      case 'host.browser':
        handleBrowserCall(message)
        break
    }
  }

  const handleHostLine = (line: string): void => {
    if (line.startsWith(SHELL_PREFIX)) {
      const message = parseHostLine(line)
      if (isRecord(message) && typeof message.type === 'string') {
        handleShellMessage({ ...message, type: message.type })
      } else {
        console.error('Message de l’hôte sans type ignoré.')
      }
      return
    }

    if (line.startsWith(PREVIEW_LOADED_PREFIX)) {
      const message = parseHostLine(line)
      if (!message) {
        return
      }
      guard.rememberPreview(readPreviewUrl(message))
    }

    if (line.startsWith(HELLO_PREFIX)) {
      helloLine = withoutSession(line)
    }

    router.route(line, {
      toMain: sendToWeb,
      toWindow: (windowId, routed) => sendToWindow(detachedWindows.get(windowId), routed),
      toAll: (routed) => {
        sendToWeb(routed)
        detachedWindows.forEach((detached) => sendToWindow(detached, routed))
      },
    })
  }

  const restartBackend = (): void => {
    restartTimer = null
    if (quitting || target.isDestroyed()) {
      return
    }

    destroyDetachedWindows()
    backend = launchBackend()
    backend.send({ type: 'host.active', active: target.isFocused() })
    target.webContents.reload()
  }

  const handleHostExit = (code: number | null): void => {
    backend = null
    electronActivity.stop()
    notifier.clear()
    browsers.closeAll()
    if (!quitting && canRestart()) {
      console.error(`L’hôte de Tily s’est arrêté (code ${code ?? 'inconnu'}) : redémarrage.`)
      restartTimer = setTimeout(restartBackend, RESTART_DELAY_MS)
      return
    }

    if (!quitting) {
      dialog.showErrorBox('Tily', `L’hôte de Tily s’est arrêté (code ${code ?? 'inconnu'}).`)
    }

    quitting = true
    app.quit()
  }

  const launchBackend = (): Backend => new Backend(backendExecutable(), environment, handleHostLine, handleHostExit)

  backend = launchBackend()

  const contents = target.webContents
  contents.session.setPermissionRequestHandler((_contents, permission, callback) => callback(ALLOWED_PERMISSIONS.has(permission)))
  contents.session.setPermissionCheckHandler((_contents, permission) => ALLOWED_PERMISSIONS.has(permission))
  serveApplication(contents.session, rendererRoot())
  resources.serve(contents.session)
  guard.attach(contents)

  const readPanes = (value: unknown): string[] | null => (Array.isArray(value) && value.every((pane) => typeof pane === 'string') ? (value as string[]) : null)

  const openDetachedWindow = (receiveJson: string): number => {
    const created = createWindow(true)
    const id = created.webContents.id
    detachedWindows.set(id, created)
    pendingReceives.set(id, receiveJson)
    guard.attach(created.webContents)
    trackActivity(created)
    created.on('close', (event) => {
      if (!quitting && router.panesOf(id).length > 0) {
        event.preventDefault()
        sendToWindow(created, JSON.stringify({ type: 'window.closeRequested' }))
      }
    })
    created.on('closed', () => {
      detachedWindows.delete(id)
      if (!quitting && closeTimer && detachedWindows.size === 0) {
        sendCloseRequest()
      }
      pendingReceives.delete(id)
      router.panesOf(id).forEach((pane) => {
        router.forget(pane)
        backend?.send({ type: 'terminal.close', pane })
      })
    })
    created.once('ready-to-show', () => created.show())
    void created.loadURL(`${startUrl()}${DETACHED_QUERY}`)
    return id
  }

  const handleWindowMessage = (sender: BrowserWindow, message: WebMessage): boolean => {
    switch (message.type) {
      case 'window.hold': {
        const panes = readPanes(message.panes)
        if (panes) {
          router.hold(panes)
          sendToWindow(sender, JSON.stringify({ type: 'window.held' }))
        }
        return true
      }
      case 'window.transfer': {
        const panes = readPanes(message.panes)
        if (!panes || !isRecord(message.payload) || (message.to !== 'new' && message.to !== 'main')) {
          console.error('Transfert de fenêtre invalide ignoré.')
          return true
        }

        const receiveJson = JSON.stringify({ type: 'window.receive', payload: message.payload })
        if (message.to === 'main') {
          router.assign(panes, null)
          sendToWindow(target, receiveJson)
          reveal(target)
        } else {
          router.assign(panes, openDetachedWindow(receiveJson))
        }
        return true
      }
      case 'window.adopted': {
        const panes = readPanes(message.panes)
        if (panes) {
          router.flush(panes).forEach((line) => sendToWindow(sender, line))
        }
        return true
      }
      case 'window.empty':
        if (sender !== target) {
          sender.destroy()
        }
        return true
      default:
        return false
    }
  }

  const trackActivity = (tracked: BrowserWindow): void => {
    tracked.on('focus', () => backend?.send({ type: 'host.active', active: true }))
    tracked.on('blur', () => backend?.send({ type: 'host.active', active: BrowserWindow.getFocusedWindow() !== null }))
  }

  ipcMain.on(SEND_CHANNEL, (event, message: unknown) => {
    const senderWindow = event.sender === contents ? target : detachedWindows.get(event.sender.id)
    if (!senderWindow) {
      return
    }

    if (!isWebMessage(message)) {
      console.error('Message du web sans type refusé.')
      return
    }

    if (handleWindowMessage(senderWindow, message)) {
      return
    }

    if (message.type === 'terminal.close' && typeof message.pane === 'string') {
      router.forget(message.pane)
    }

    if (senderWindow === target) {
      if (message.type === 'activity.watch') {
        electronActivity.watch(message.active === true)
      }

      handleWebMessage(target, message)
      return
    }

    if (message.type === 'app.ready') {
      if (helloLine) {
        sendToWindow(senderWindow, helloLine)
      }
      const pending = pendingReceives.get(event.sender.id)
      if (pending) {
        pendingReceives.delete(event.sender.id)
        sendToWindow(senderWindow, pending)
      }
      return
    }

    if (!router.isDetachedMessageAllowed(message.type)) {
      console.error(`Message refusé pour une fenêtre détachée : ${message.type}`)
      return
    }

    if (message.type === 'terminal.create' && typeof message.pane === 'string') {
      router.claim(message.pane, event.sender.id)
    }
    backend?.send(message)
  })

  trackActivity(target)
  target.on('close', (event) => {
    if (!quitting && restartTimer) {
      quit()
      return
    }

    if (!quitting) {
      event.preventDefault()
      requestHostClose()
    }
  })
  target.once('ready-to-show', () => {
    target.maximize()
    target.show()
  })
  await target.loadURL(startUrl())
}

const handleWebMessage = (target: BrowserWindow, message: WebMessage): void => {
  switch (message.type) {
    case 'dialog.pick': {
      const request = readPickRequest(message)
      if (!request) {
        console.error('Demande de sélection de chemin invalide refusée.')
        break
      }

      void pickPath(target, request.target).then((path) => {
        if (path) {
          sendToWeb(JSON.stringify({ type: 'dialog.picked', field: request.field, path }))
        }
      })
      break
    }
    case 'settings.export':
      void pickPreferencesToExport(target).then((path) => path && backend?.send({ type: 'settings.export', path }))
      break
    case 'settings.import':
      void pickPreferencesToImport(target).then((path) => path && backend?.send({ type: 'settings.import', path }))
      break
    default:
      if (WEB_MESSAGE_TYPES.has(message.type) || WEB_MESSAGE_PREFIXES.some((prefix) => message.type.startsWith(prefix))) {
        backend?.send(message)
      } else {
        console.error(`Message du web refusé : ${message.type}`)
      }
  }
}

app.on('before-quit', (event) => {
  if (!quitting && restartTimer) {
    quitting = true
    cancelRestart()
    return
  }

  if (!quitting && window && !window.isDestroyed()) {
    event.preventDefault()
    requestHostClose()
  }
})

app.on('window-all-closed', () => {
  if (!quitting) {
    return
  }

  if (backend) {
    backend.stop()
  } else {
    app.quit()
  }
})

app.on('activate', showWindow)

app.on('second-instance', showWindow)

if (app.requestSingleInstanceLock()) {
  app.whenReady().then(start).catch((error: Error) => {
    dialog.showErrorBox('Tily', `Tily n’a pas pu démarrer : ${error.message}`)
    app.exit(1)
  })
} else {
  app.quit()
}
