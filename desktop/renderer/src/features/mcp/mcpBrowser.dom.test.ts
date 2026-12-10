import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBrowserPane, type Pane } from '../../model/session'
import { navigateBrowserPane, reloadBrowserPane } from './mcpBrowser'
import type { PanePlace } from './mcpPanes'

const AGENT_PANE = 'agent'
const ADDRESS = 'https://exemple.fr'

const doubles = vi.hoisted(() => ({
  requireConsent: vi.fn(),
  requestBrowser: vi.fn(),
  place: undefined as unknown,
}))

vi.mock('./mcpConsent', () => ({ requireConsent: doubles.requireConsent, paneLabel: () => 'pane du navigateur' }))
vi.mock('../browser/browserRequests', () => ({ requestBrowser: doubles.requestBrowser }))
vi.mock('../browser/browserLayer', () => ({ isBrowserStarted: () => true }))
vi.mock('../browser/browserStore', () => ({ useBrowserStore: { getState: () => ({ states: new Proxy({}, { get: () => ({}) }) }) } }))
vi.mock('./mcpPanes', () => ({
  requirePlace: () => doubles.place,
  locationOf: () => 'Workspace › Onglet',
  placeOf: () => undefined,
  placesOf: () => [],
  requireSession: () => ({}),
}))

const browserPlace = (owner?: string): PanePlace => {
  const pane: Pane = { ...createBrowserPane('/tmp', 'zsh', ADDRESS), owner }
  return { workspace: {}, tab: {}, pane } as PanePlace
}

describe('navigation MCP dans un pane navigateur', () => {
  beforeEach(() => {
    doubles.requireConsent.mockReset().mockResolvedValue(undefined)
    doubles.requestBrowser.mockReset().mockResolvedValue({ url: ADDRESS, title: 'Exemple' })
  })

  it('demande l’accord de l’utilisateur avant de naviguer dans un pane qu’il a ouvert', async () => {
    doubles.place = browserPlace()

    await navigateBrowserPane({ pane: 'browser', url: ADDRESS }, AGENT_PANE)

    expect(doubles.requireConsent).toHaveBeenCalledWith(expect.objectContaining({ caller: AGENT_PANE, detail: ADDRESS }))
  })

  it('demande l’accord de l’utilisateur avant de recharger un pane qu’il a ouvert', async () => {
    doubles.place = browserPlace()

    await reloadBrowserPane({ pane: 'browser' }, AGENT_PANE)

    expect(doubles.requireConsent).toHaveBeenCalledTimes(1)
  })

  it('ne demande rien dans un pane ouvert par l’agent lui-même', async () => {
    doubles.place = browserPlace(AGENT_PANE)

    await navigateBrowserPane({ pane: 'browser', url: ADDRESS }, AGENT_PANE)
    await reloadBrowserPane({ pane: 'browser' }, AGENT_PANE)

    expect(doubles.requireConsent).not.toHaveBeenCalled()
  })

  it('ne charge pas l’adresse quand l’utilisateur refuse', async () => {
    doubles.place = browserPlace()
    doubles.requireConsent.mockRejectedValue(new Error('refusé'))

    await expect(navigateBrowserPane({ pane: 'browser', url: ADDRESS }, AGENT_PANE)).rejects.toThrow('refusé')

    expect(doubles.requestBrowser).not.toHaveBeenCalled()
  })
})
