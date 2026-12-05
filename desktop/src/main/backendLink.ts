import { app, dialog } from 'electron'
import { Backend } from './backend'
import { backendExecutable } from './paths'

const RESTART_DELAY_MS = 1_000
const RESTART_WINDOW_MS = 60_000
const MAX_RESTARTS = 3

export interface BackendLinkHandlers {
  onLine: (line: string) => void
  onLost: () => void
  isQuitting: () => boolean
  markQuitting: () => void
  canRestartWindow: () => boolean
  beforeRestart: () => void
  afterRestart: () => void
}

export class BackendLink {
  private backend: Backend | null = null
  private restartTimer: NodeJS.Timeout | null = null
  private readonly restartTimes: number[] = []
  private environment: NodeJS.ProcessEnv = {}
  private handlers: BackendLinkHandlers | null = null

  get isRunning(): boolean {
    return this.backend !== null
  }

  get hasPendingRestart(): boolean {
    return this.restartTimer !== null
  }

  attach(handlers: BackendLinkHandlers): void {
    this.handlers = handlers
  }

  launch(environment?: NodeJS.ProcessEnv): void {
    if (environment) {
      this.environment = environment
    }

    const handlers = this.handlers
    if (!handlers) {
      throw new Error('Liaison avec l’hôte non initialisée.')
    }

    this.backend = new Backend(backendExecutable(), this.environment, handlers.onLine, (code) => this.handleExit(code))
  }

  send(message: unknown): void {
    this.backend?.send(message)
  }

  stop(): void {
    this.backend?.stop()
  }

  cancelRestart(): void {
    if (this.restartTimer) {
      clearTimeout(this.restartTimer)
      this.restartTimer = null
    }
  }

  private canRestart(): boolean {
    const now = Date.now()
    const recentRestarts = this.restartTimes.filter((time) => now - time < RESTART_WINDOW_MS)
    this.restartTimes.splice(0, this.restartTimes.length, ...recentRestarts)
    if (this.restartTimes.length >= MAX_RESTARTS) {
      return false
    }

    this.restartTimes.push(now)
    return true
  }

  private restart(): void {
    this.restartTimer = null
    const handlers = this.handlers
    if (!handlers || handlers.isQuitting() || !handlers.canRestartWindow()) {
      return
    }

    handlers.beforeRestart()
    this.launch()
    handlers.afterRestart()
  }

  private handleExit(code: number | null): void {
    const handlers = this.handlers
    this.backend = null
    handlers?.onLost()
    const quitting = handlers?.isQuitting() ?? false
    if (!quitting && this.canRestart()) {
      console.error(`L’hôte de Tily s’est arrêté (code ${code ?? 'inconnu'}) : redémarrage.`)
      this.restartTimer = setTimeout(() => this.restart(), RESTART_DELAY_MS)
      return
    }

    if (!quitting) {
      dialog.showErrorBox('Tily', `L’hôte de Tily s’est arrêté (code ${code ?? 'inconnu'}).`)
    }

    handlers?.markQuitting()
    app.quit()
  }
}
