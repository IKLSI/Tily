import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { createBrowserPane, createWorkspace, tabOfPane } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { sessionOf } from '../../stores/sessionTestSupport'
import { startBrowserLayer } from './browserLayer'

const host = vi.hoisted(() => ({ send: vi.fn(), requestBrowser: vi.fn() }))

vi.mock('../../bridge/bridge', () => ({ bridge: { send: host.send, on: vi.fn(), available: true } }))
vi.mock('./browserRequests', () => ({ requestBrowser: host.requestBrowser }))

const FRAME_MS = 16
const SETTLED_MS = 1000

const paneRect = (left: number): DOMRect => ({ left, top: 0, right: left + 400, bottom: 300, width: 400, height: 300, x: left, y: 0, toJSON: () => ({}) })

describe('startBrowserLayer', () => {
  let stop: () => void = () => {}
  let body: HTMLElement
  let elementFromPoint: Mock<(x: number, y: number) => Element | null>

  beforeEach(() => {
    vi.useFakeTimers()
    host.send.mockReset()
    host.requestBrowser.mockReset().mockReturnValue(new Promise(() => {}))
    const workspace = createWorkspace('Tily', '/tmp', 'zsh')
    const pane = createBrowserPane('/tmp', 'zsh', 'http://localhost:5173')
    workspace.tabs.push(tabOfPane(pane))
    useSessionStore.getState().load(sessionOf([workspace]))
    body = document.createElement('div')
    body.dataset.browserBody = pane.id
    body.getBoundingClientRect = () => paneRect(0)
    document.body.append(body)
    elementFromPoint = vi.fn((): Element | null => body)
    document.elementFromPoint = elementFromPoint
    stop = startBrowserLayer()
  })

  afterEach(() => {
    stop()
    document.body.replaceChildren()
    vi.useRealTimers()
  })

  it('ne refait plus le test de recouvrement quand rien ne change', async () => {
    await vi.advanceTimersByTimeAsync(SETTLED_MS)
    const calls = elementFromPoint.mock.calls.length

    await vi.advanceTimersByTimeAsync(SETTLED_MS)

    expect(calls).toBeGreaterThan(0)
    expect(elementFromPoint.mock.calls.length).toBe(calls)
  })

  it('refait le test quand le pane se déplace', async () => {
    await vi.advanceTimersByTimeAsync(SETTLED_MS)
    const calls = elementFromPoint.mock.calls.length

    body.getBoundingClientRect = () => paneRect(50)
    await vi.advanceTimersByTimeAsync(FRAME_MS * 2)

    expect(elementFromPoint.mock.calls.length).toBeGreaterThan(calls)
  })

  it('masque le pane quand un dialogue s’ouvre après une période calme', async () => {
    await vi.advanceTimersByTimeAsync(SETTLED_MS)
    expect(host.requestBrowser).not.toHaveBeenCalled()

    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    document.body.append(dialog)
    await vi.advanceTimersByTimeAsync(FRAME_MS * 2)

    expect(host.requestBrowser).toHaveBeenCalledWith(expect.objectContaining({ type: 'browser.snapshot' }))
  })

  it('masque le pane quand un élément flottant le recouvre', async () => {
    await vi.advanceTimersByTimeAsync(SETTLED_MS)

    const menu = document.createElement('div')
    document.body.append(menu)
    elementFromPoint.mockReturnValue(menu)
    await vi.advanceTimersByTimeAsync(FRAME_MS * 2)

    expect(host.requestBrowser).toHaveBeenCalledWith(expect.objectContaining({ type: 'browser.snapshot' }))
  })
})
