import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebToHostMessage } from '../../bridge/messages'
import { useUiStore } from '../../stores/uiStore'
import { cancelClose, requestClose } from './closeGuard'
import { receiveQueriedActivity } from './paneActivity'

const sent = vi.hoisted(() => [] as unknown[])

vi.mock('../../bridge/bridge', () => ({ bridge: { available: true, send: (message: unknown) => sent.push(message) } }))
vi.mock('./textPersistence', () => ({ closeApplication: vi.fn() }))

const ANSWER_TIMEOUT_MS = 3000

const requestOf = (index: number): number => (sent[index] as Extract<WebToHostMessage, { type: 'terminal.activity' }>).request!

describe('requestClose', () => {
  beforeEach(() => {
    sent.length = 0
    useUiStore.getState().hideCloseConfirmation()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('répond à chaque demande croisée avec sa propre activité', async () => {
    const first = { proceed: vi.fn(), cancelled: vi.fn() }
    const second = { proceed: vi.fn(), cancelled: vi.fn() }
    requestClose('Premier', ['pane-a'], first.proceed, undefined, first.cancelled)
    requestClose('Second', ['pane-b'], second.proceed, undefined, second.cancelled)

    receiveQueriedActivity(requestOf(1), [{ paneId: 'pane-b', processes: ['vim'] }])
    receiveQueriedActivity(requestOf(0), [])
    await vi.runAllTimersAsync()

    expect(first.proceed).toHaveBeenCalledOnce()
    expect(second.proceed).not.toHaveBeenCalled()
    expect(useUiStore.getState().closeConfirmation?.title).toBe('Second')
  })

  it('demande confirmation pour tous les panes quand l’hôte ne répond pas', async () => {
    const proceed = vi.fn()
    requestClose('Fermer ?', ['pane-a', 'pane-b'], proceed)

    await vi.advanceTimersByTimeAsync(ANSWER_TIMEOUT_MS)

    expect(proceed).not.toHaveBeenCalled()
    expect(useUiStore.getState().closeConfirmation?.panes.map((pane) => pane.paneId)).toEqual(['pane-a', 'pane-b'])
  })

  it('annule la confirmation remplacée par une autre', async () => {
    const cancelled = vi.fn()
    requestClose('Premier', ['pane-a'], vi.fn(), undefined, cancelled)
    requestClose('Second', ['pane-b'], vi.fn())

    receiveQueriedActivity(requestOf(0), [{ paneId: 'pane-a', processes: ['node'] }])
    receiveQueriedActivity(requestOf(1), [{ paneId: 'pane-b', processes: ['vim'] }])
    await vi.runAllTimersAsync()
    cancelClose()

    expect(cancelled).toHaveBeenCalledOnce()
  })
})
