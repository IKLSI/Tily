import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TerminalHandle } from './terminalHandle'
import { dropPendingResize, queueResize, RESIZE_SEND_DELAY_MS, sendPendingResize } from './terminalResize'

const host = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('../../bridge/bridge', () => ({ bridge: { send: host.send } }))

const handleOf = (paneId: string): TerminalHandle => ({ paneId }) as TerminalHandle

describe('terminalResize', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    host.send.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('regroupe les redimensionnements d’un glissement en un seul envoi des dernières dimensions', () => {
    const handle = handleOf('pane')

    queueResize(handle, 80, 24)
    queueResize(handle, 81, 24)
    queueResize(handle, 82, 25)
    expect(host.send).not.toHaveBeenCalled()
    vi.advanceTimersByTime(RESIZE_SEND_DELAY_MS)

    expect(host.send).toHaveBeenCalledTimes(1)
    expect(host.send).toHaveBeenCalledWith({ type: 'terminal.resize', pane: 'pane', cols: 82, rows: 25 })
  })

  it('envoie tout de suite le redimensionnement en attente', () => {
    const handle = handleOf('pane')
    queueResize(handle, 100, 30)

    sendPendingResize(handle)
    vi.advanceTimersByTime(RESIZE_SEND_DELAY_MS)

    expect(host.send).toHaveBeenCalledTimes(1)
    expect(host.send).toHaveBeenCalledWith({ type: 'terminal.resize', pane: 'pane', cols: 100, rows: 30 })
  })

  it('n’envoie rien quand aucun redimensionnement n’attend', () => {
    sendPendingResize(handleOf('pane'))

    expect(host.send).not.toHaveBeenCalled()
  })

  it('oublie le redimensionnement en attente d’un terminal cédé', () => {
    const handle = handleOf('pane')
    queueResize(handle, 100, 30)

    dropPendingResize(handle)
    vi.advanceTimersByTime(RESIZE_SEND_DELAY_MS)

    expect(host.send).not.toHaveBeenCalled()
  })

  it('garde un regroupement distinct par pane', () => {
    queueResize(handleOf('gauche'), 60, 20)
    queueResize(handleOf('droite'), 70, 20)

    vi.advanceTimersByTime(RESIZE_SEND_DELAY_MS)

    expect(host.send).toHaveBeenCalledTimes(2)
  })
})
