import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTab, createWorkspace, panesOf } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { sessionOf } from '../../stores/sessionTestSupport'
import { closeTabWithoutAsking } from './tabLifecycle'

const terminal = vi.hoisted(() => ({ flushedSnapshot: vi.fn(), keepClosedTabText: vi.fn() }))

vi.mock('./terminalRegistry', () => ({ terminalRegistry: { flushedSnapshot: terminal.flushedSnapshot } }))
vi.mock('./textPersistence', () => ({ keepClosedTabText: terminal.keepClosedTabText, takeClosedTabText: vi.fn() }))
vi.mock('./terminalActions', () => ({ focusPane: vi.fn() }))

describe('closeTabWithoutAsking', () => {
  beforeEach(() => {
    terminal.flushedSnapshot.mockReset()
    terminal.keepClosedTabText.mockReset()
  })

  it('ferme l’onglet après le vidage des écritures du terminal et garde son texte', async () => {
    const workspace = createWorkspace('Tily', '/tmp', 'zsh')
    const closing = createTab('/tmp', 'zsh')
    workspace.tabs.push(closing)
    useSessionStore.getState().load(sessionOf([workspace]))
    const paneId = panesOf(closing.tree)[0]!.id
    let flush: (text: Record<string, string>) => void = () => {}
    terminal.flushedSnapshot.mockReturnValue(new Promise((resolve) => (flush = resolve)))

    const closed = closeTabWithoutAsking(closing.id)

    expect(useSessionStore.getState().session!.workspaces[0]!.tabs).toHaveLength(2)
    flush({ [paneId]: 'dernière ligne' })
    await closed
    expect(useSessionStore.getState().session!.workspaces[0]!.tabs.map((tab) => tab.id)).not.toContain(closing.id)
    expect(terminal.keepClosedTabText).toHaveBeenCalledWith({ [paneId]: 'dernière ligne' })
  })
})
