import { app, dialog } from 'electron'
import { ActivityWatchers } from './activityWatchers'
import { BackendLink } from './backendLink'
import { BrowserPanes } from './browserPanes'
import { ElectronActivity } from './electronActivity'
import { HostMessages } from './hostMessages'
import { Lifecycle } from './lifecycle'
import { buildMenu } from './menu'
import { NavigationGuard } from './navigationGuard'
import { Notifier } from './notifications'
import { startUrl, rendererRoot } from './paths'
import { PreviewResources, registerAppScheme, serveApplication } from './protocols'
import { resolveEnvironment } from './shellEnvironment'
import { WebMessages } from './webMessages'
import { WindowManager } from './windowManager'
import { WindowRouter } from './windowRouter'

const ALLOWED_PERMISSIONS = new Set(['clipboard-read', 'clipboard-sanitized-write'])

let windows: WindowManager | null = null
const router = new WindowRouter()
const link = new BackendLink()
const lifecycle = new Lifecycle(link)

registerAppScheme()

const start = async (): Promise<void> => {
  buildMenu()
  const environment = { ...(await resolveEnvironment()), TILY_APP_PID: String(process.pid) }
  const manager = new WindowManager(router, {
    isQuitting: () => lifecycle.isQuitting,
    attachContents: (attached) => guard.attach(attached),
    onActiveChange: (active) => link.send({ type: 'host.active', active }),
    onDetachedClosed: (id) => {
      lifecycle.completeCloseWhenNoDetachedWindow()
      activityWatchers.update(id, false)
      router.panesOf(id).forEach((pane) => {
        router.forget(pane)
        link.send({ type: 'terminal.close', pane })
      })
    },
  })
  windows = manager
  lifecycle.bind(manager)
  const target = manager.createMain()
  const notifier = new Notifier((pane) => {
    manager.showWindowOfPane(pane)
    link.send({ type: 'host.notificationClicked', pane })
  })
  const resources = new PreviewResources((id, url) => link.send({ type: 'host.resource', id, url }))
  const guard = new NavigationGuard(startUrl(), (url) => link.send({ type: 'host.previewNavigate', url }))
  const browsers = new BrowserPanes(target, (pane, kind, details) => link.send({ type: 'host.browserEvent', pane, kind, ...details }))
  const activityWatchers = new ActivityWatchers(
    (watcherId, json) => manager.send(manager.windowOfContents(watcherId), json),
    (active) => {
      electronActivity.watch(active)
      link.send({ type: 'activity.watch', active })
    },
  )
  const electronActivity = new ElectronActivity(() => target.webContents.getOSProcessId(), () => browsers.processIds(), (json) => activityWatchers.sendToWatchers(json))

  const hostMessages = new HostMessages({ link, router, windows: manager, activityWatchers, notifier, resources, browsers, guard, quit: () => lifecycle.quit() })

  link.attach({
    onLine: (line) => hostMessages.handleLine(line),
    onLost: () => {
      electronActivity.stop()
      activityWatchers.clear()
      notifier.clear()
      browsers.closeAll()
    },
    isQuitting: () => lifecycle.isQuitting,
    markQuitting: () => lifecycle.markQuitting(),
    canRestartWindow: () => !target.isDestroyed(),
    beforeRestart: () => manager.destroyDetachedWindows(),
    afterRestart: () => {
      link.send({ type: 'host.active', active: target.isFocused() })
      target.webContents.reload()
    },
  })
  link.launch(environment)

  const contents = target.webContents
  contents.session.setPermissionRequestHandler((_contents, permission, callback) => callback(ALLOWED_PERMISSIONS.has(permission)))
  contents.session.setPermissionCheckHandler((_contents, permission) => ALLOWED_PERMISSIONS.has(permission))
  serveApplication(contents.session, rendererRoot())
  resources.serve(contents.session)
  guard.attach(contents)

  new WebMessages({ link, router, windows: manager, activityWatchers, hostMessages, main: target }).register()

  manager.trackFocus(target)
  target.on('close', (event) => lifecycle.handleMainWindowClose(event))
  target.once('ready-to-show', () => {
    target.maximize()
    target.show()
  })
  await target.loadURL(startUrl())
}

app.on('before-quit', (event) => lifecycle.handleBeforeQuit(event))

app.on('window-all-closed', () => lifecycle.handleWindowAllClosed())

app.on('activate', () => windows?.showMain())

app.on('second-instance', () => windows?.showMain())

if (app.requestSingleInstanceLock()) {
  app.whenReady().then(start).catch((error: Error) => {
    dialog.showErrorBox('Tily', `Tily n’a pas pu démarrer : ${error.message}`)
    app.exit(1)
  })
} else {
  app.quit()
}
