import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allPanes, createTab, createWorkspace } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { sessionOf } from '../../stores/sessionTestSupport'
import { startTextAutosave } from './textPersistence'

const host = vi.hoisted(() => ({ send: vi.fn(), dirtyPaneIds: vi.fn() }))

vi.mock('../../bridge/bridge', () => ({ bridge: { send: host.send } }))
vi.mock('./terminalRegistry', () => ({
  RestoreKind: { Tab: 'tab', Session: 'session' },
  terminalRegistry: {
    dirtyPaneIds: host.dirtyPaneIds,
    cacheStableText: () => false,
    takeSnapshot: (paneId: string) => `texte de ${paneId}`,
    unsavedPrimedText: () => ({}),
  },
}))

const INTERVAL_SECONDS = 1
const SETTLED_MS = 2000

describe('startTextAutosave', () => {
  let stop: () => void = () => {}

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('requestIdleCallback', (callback: () => void) => setTimeout(callback, 0))
    host.send.mockReset()
  })

  afterEach(() => {
    stop()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('envoie un seul text.save pour tous les panes modifiés', async () => {
    const workspace = createWorkspace('Tily', '/tmp', 'zsh')
    workspace.tabs.push(createTab('/tmp/a', 'zsh'), createTab('/tmp/b', 'zsh'))
    useSessionStore.getState().load(sessionOf([workspace]))
    const paneIds = allPanes(useSessionStore.getState().session!).map((pane) => pane.id)
    host.dirtyPaneIds.mockReturnValueOnce(paneIds).mockReturnValue([])

    stop = startTextAutosave(INTERVAL_SECONDS)
    await vi.advanceTimersByTimeAsync(SETTLED_MS)

    const saves = host.send.mock.calls.map(([message]) => message).filter((message) => message.type === 'text.save')
    expect(saves).toHaveLength(1)
    expect(Object.keys(saves[0].text).sort()).toEqual([...paneIds].sort())
  })
})
