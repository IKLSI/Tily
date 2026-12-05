import { describe, expect, it } from 'vitest'
import { AgentState, type PaneAgent } from '../../bridge/messages'
import { companionTip, contextRatio, formatTokens, hueOf, spriteState } from './companion'

const agent = (patch: Partial<PaneAgent> = {}): PaneAgent => ({ paneId: 'p', agent: 'claude', state: AgentState.Working, ...patch })

describe('companion', () => {
  it('calcule le ratio de contexte borné', () => {
    expect(contextRatio(agent({ contextTokens: 100_000, contextWindow: 200_000 }))).toBe(0.5)
    expect(contextRatio(agent({ contextTokens: 300_000, contextWindow: 200_000 }))).toBe(1)
    expect(contextRatio(agent())).toBeNull()
  })

  it('déduit la teinte d’une couleur hexadécimale', () => {
    expect(hueOf('#ff0000')).toBe(0)
    expect(hueOf('#00ff00')).toBe(120)
    expect(hueOf('#0000ff')).toBe(240)
    expect(hueOf('#808080')).toBe(0)
  })

  it('prend la teinte verte par défaut pour une couleur illisible', () => {
    expect(hueOf('var(--color-tily-green)')).toBe(145)
  })

  it('traduit l’état de l’agent en état de mascotte', () => {
    expect(spriteState(agent({ state: AgentState.Working }))).toBe('working')
    expect(spriteState(agent({ state: AgentState.Waiting }))).toBe('waiting')
    expect(spriteState(agent({ state: AgentState.Error }))).toBe('error')
    expect(spriteState(agent({ state: AgentState.Unknown }))).toBe('idle')
    expect(spriteState(agent({ state: AgentState.Done }))).toBe('done')
    expect(spriteState(agent({ state: AgentState.Done, interrupted: true }))).toBe('interrupted')
  })

  it('formate les jetons', () => {
    expect(formatTokens(undefined)).toBe('')
    expect(formatTokens(850)).toBe('850')
    expect(formatTokens(142_300)).toBe('142k')
    expect(formatTokens(1_250_000)).toBe('1.3M')
  })

  it('compose la carte de survol avec les jetons et l’onglet', () => {
    expect(companionTip(agent({ contextTokens: 110_000 }), 'api')).toBe('110k tokens · api')
    expect(companionTip(agent({ contextTokens: 850 }), 'api')).toBe('850 tokens · api')
  })

  it('signale un contexte inconnu', () => {
    expect(companionTip(agent(), 'api')).toBe('Contexte inconnu')
  })
})
