import type { ActivityWatchers } from './activityWatchers'
import type { BackendLink } from './backendLink'
import type { BrowserPanes } from './browserPanes'
import { isBrowserCall, isFiniteNumber, isNotifyRequest, isRecord, readPreviewUrl, readResourceResult } from './messageGuards'
import type { NavigationGuard } from './navigationGuard'
import { bounceDock, type Notifier } from './notifications'
import type { PreviewResources } from './protocols'
import type { WindowManager } from './windowManager'
import type { WindowRouter } from './windowRouter'

const SHELL_PREFIX = '{"type":"host.'
const PREVIEW_LOADED_PREFIX = '{"type":"preview.loaded"'
const ACTIVITY_PREFIX = '{"type":"activity.'
const HELLO_PREFIX = '{"type":"app.hello"'

interface ShellMessage {
  type: string
  [key: string]: unknown
}

export interface HostMessageDependencies {
  link: BackendLink
  router: WindowRouter
  windows: WindowManager
  activityWatchers: ActivityWatchers
  notifier: Notifier
  resources: PreviewResources
  browsers: BrowserPanes
  guard: NavigationGuard
  quit: () => void
}

const parseHostLine = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch (error) {
    console.error('Message illisible de l’hôte ignoré :', error)
    return null
  }
}

const withoutSession = (line: string): string | null => {
  const message = parseHostLine(line)
  return isRecord(message) ? JSON.stringify({ ...message, session: null, text: {} }) : null
}

export class HostMessages {
  private helloLine: string | null = null

  constructor(private readonly dependencies: HostMessageDependencies) {}

  get hello(): string | null {
    return this.helloLine
  }

  handleLine(line: string): void {
    const { router, windows, activityWatchers, guard } = this.dependencies
    if (line.startsWith(SHELL_PREFIX)) {
      const message = parseHostLine(line)
      if (isRecord(message) && typeof message.type === 'string') {
        this.handleShellMessage({ ...message, type: message.type })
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
      this.helloLine = withoutSession(line)
    }

    if (line.startsWith(ACTIVITY_PREFIX)) {
      activityWatchers.sendToWatchers(line)
      return
    }

    router.route(line, {
      toMain: (routed) => windows.sendToMain(routed),
      toWindow: (windowId, routed) => windows.sendToDetached(windowId, routed),
      toAll: (routed) => windows.sendToAll(routed),
    })
  }

  private handleShellMessage(message: ShellMessage): void {
    const { notifier, resources, browsers, quit } = this.dependencies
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
        this.handleBrowserCall(message)
        break
    }
  }

  private handleBrowserCall(message: ShellMessage): void {
    const { link, browsers } = this.dependencies
    if (!isBrowserCall(message)) {
      console.error('Appel du navigateur invalide ignoré.')
      if (isFiniteNumber(message.id)) {
        link.send({ type: 'host.browserResult', id: message.id, error: 'appel du navigateur invalide' })
      }
      return
    }

    browsers
      .call(message)
      .then((result) => link.send({ type: 'host.browserResult', id: message.id, result: result ?? null }))
      .catch((error: unknown) => link.send({ type: 'host.browserResult', id: message.id, error: error instanceof Error ? error.message : String(error) }))
  }
}
