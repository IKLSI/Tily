import { ipcMain, type BrowserWindow } from 'electron'
import type { ActivityWatchers } from './activityWatchers'
import type { BackendLink } from './backendLink'
import { isWebMessageAllowed } from './bridgeManifest'
import { pickPath, pickPreferencesToExport, pickPreferencesToImport } from './dialogs'
import type { HostMessages } from './hostMessages'
import { isRecord, isWebMessage, readPickRequest, type WebMessage } from './messageGuards'
import type { WindowManager } from './windowManager'
import type { WindowRouter } from './windowRouter'

const SEND_CHANNEL = 'tily:send'

export interface WebMessageDependencies {
  link: BackendLink
  router: WindowRouter
  windows: WindowManager
  activityWatchers: ActivityWatchers
  hostMessages: HostMessages
  main: BrowserWindow
}

const readPanes = (value: unknown): string[] | null => (Array.isArray(value) && value.every((pane) => typeof pane === 'string') ? (value as string[]) : null)

export class WebMessages {
  constructor(private readonly dependencies: WebMessageDependencies) {}

  register(): void {
    ipcMain.on(SEND_CHANNEL, (event, message: unknown) => this.handleIpc(event.sender.id, message))
  }

  private handleIpc(senderId: number, message: unknown): void {
    const { link, router, windows, activityWatchers, hostMessages, main } = this.dependencies
    const senderWindow = windows.windowOfContents(senderId)
    if (!senderWindow) {
      return
    }

    if (!isWebMessage(message)) {
      console.error('Message du web sans type refusé.')
      return
    }

    if (this.handleWindowMessage(senderWindow, message)) {
      return
    }

    if (message.type === 'activity.watch') {
      activityWatchers.update(senderId, message.active === true)
      return
    }

    if (message.type === 'terminal.close' && typeof message.pane === 'string') {
      router.forget(message.pane)
    }

    if (senderWindow === main) {
      this.handleWebMessage(main, message)
      return
    }

    if (message.type === 'app.ready') {
      if (hostMessages.hello) {
        windows.send(senderWindow, hostMessages.hello)
      }
      const pending = windows.takePendingReceive(senderId)
      if (pending) {
        windows.send(senderWindow, pending)
      }
      return
    }

    if (!router.isDetachedMessageAllowed(message.type)) {
      console.error(`Message refusé pour une fenêtre détachée : ${message.type}`)
      return
    }

    if (message.type === 'terminal.create' && typeof message.pane === 'string') {
      router.claim(message.pane, senderId)
    }
    link.send(message)
  }

  private handleWindowMessage(sender: BrowserWindow, message: WebMessage): boolean {
    const { router, windows, main } = this.dependencies
    switch (message.type) {
      case 'window.hold': {
        const panes = readPanes(message.panes)
        if (panes) {
          router.hold(panes)
          windows.send(sender, JSON.stringify({ type: 'window.held' }))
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
          windows.send(main, receiveJson)
          windows.reveal(main)
        } else {
          router.assign(panes, windows.openDetachedWindow(receiveJson))
        }
        return true
      }
      case 'window.adopted': {
        const panes = readPanes(message.panes)
        if (panes) {
          router.flush(panes).forEach((line) => windows.send(sender, line))
        }
        return true
      }
      case 'window.release': {
        const panes = readPanes(message.panes)
        if (panes) {
          router.flush(panes).forEach((line) => windows.send(sender, line))
        }
        return true
      }
      case 'window.empty':
        if (sender !== main) {
          sender.destroy()
        }
        return true
      default:
        return false
    }
  }

  private handleWebMessage(target: BrowserWindow, message: WebMessage): void {
    const { link, windows } = this.dependencies
    switch (message.type) {
      case 'dialog.pick': {
        const request = readPickRequest(message)
        if (!request) {
          console.error('Demande de sélection de chemin invalide refusée.')
          break
        }

        void pickPath(target, request.target).then((path) => {
          if (path) {
            windows.sendToMain(JSON.stringify({ type: 'dialog.picked', field: request.field, path }))
          }
        })
        break
      }
      case 'settings.export':
        void pickPreferencesToExport(target).then((path) => path && link.send({ type: 'settings.export', path }))
        break
      case 'settings.import':
        void pickPreferencesToImport(target).then((path) => path && link.send({ type: 'settings.import', path }))
        break
      default:
        if (isWebMessageAllowed(message.type)) {
          link.send(message)
        } else {
          console.error(`Message du web refusé : ${message.type}`)
        }
    }
  }
}
