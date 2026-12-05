import { app } from 'electron'
import type { BackendLink } from './backendLink'
import type { WindowManager } from './windowManager'

const CLOSE_ATTACH_TIMEOUT_MS = 3_000

export class Lifecycle {
  private windows: WindowManager | null = null
  private closeTimer: NodeJS.Timeout | null = null
  private quitting = false

  constructor(private readonly link: BackendLink) {}

  get isQuitting(): boolean {
    return this.quitting
  }

  bind(windows: WindowManager): void {
    this.windows = windows
  }

  markQuitting(): void {
    this.quitting = true
  }

  quit(): void {
    this.quitting = true
    this.link.cancelRestart()
    this.windows?.destroyDetachedWindows()
    this.windows?.mainWindow?.destroy()
  }

  requestHostClose(): void {
    if (this.closeTimer) {
      return
    }
    if (!this.windows || this.windows.detachedCount === 0) {
      this.sendCloseRequest()
      return
    }
    this.windows.sendToDetachedWindows(JSON.stringify({ type: 'window.closeRequested' }))
    this.closeTimer = setTimeout(() => this.sendCloseRequest(), CLOSE_ATTACH_TIMEOUT_MS)
  }

  completeCloseWhenNoDetachedWindow(): void {
    if (!this.quitting && this.closeTimer && this.windows?.detachedCount === 0) {
      this.sendCloseRequest()
    }
  }

  handleMainWindowClose(event: { preventDefault: () => void }): void {
    if (!this.quitting && this.link.hasPendingRestart) {
      this.quit()
      return
    }

    if (!this.quitting) {
      event.preventDefault()
      this.requestHostClose()
    }
  }

  handleBeforeQuit(event: { preventDefault: () => void }): void {
    if (!this.quitting && this.link.hasPendingRestart) {
      this.quitting = true
      this.link.cancelRestart()
      return
    }

    if (!this.quitting && this.windows?.mainWindow && !this.windows.mainWindow.isDestroyed()) {
      event.preventDefault()
      this.requestHostClose()
    }
  }

  handleWindowAllClosed(): void {
    if (!this.quitting) {
      return
    }

    if (this.link.isRunning) {
      this.link.stop()
    } else {
      app.quit()
    }
  }

  private sendCloseRequest(): void {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer)
      this.closeTimer = null
    }
    this.link.send({ type: 'host.closeRequested' })
  }
}
