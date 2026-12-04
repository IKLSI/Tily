import { describe, expect, it } from 'vitest'
import { AgentState, type PaneAgent } from '../../bridge/messages'
import { companionLabel, companionSize, contextRatio, formatTokens, isContextHigh, shapeOf, visibleSubagents } from './companion'

const agent = (patch: Partial<PaneAgent> = {}): PaneAgent => ({ paneId: 'p', agent: 'claude', state: AgentState.Working, ...patch })

describe('companion', () => {
  it('garde la même forme pour un même pane', () => {
    expect(shapeOf('pane-a')).toBe(shapeOf('pane-a'))
  })

  it('calcule le ratio de contexte borné', () => {
    expect(contextRatio(agent({ contextTokens: 100_000, contextWindow: 200_000 }))).toBe(0.5)
    expect(contextRatio(agent({ contextTokens: 300_000, contextWindow: 200_000 }))).toBe(1)
    expect(contextRatio(agent())).toBeNull()
  })

  it('borne la taille entre 36 et 58 px', () => {
    expect(companionSize(0)).toBe(36)
    expect(companionSize(1)).toBe(58)
    expect(companionSize(null)).toBe(44)
  })

  it('signale un contexte élevé au-delà de 80 %', () => {
    expect(isContextHigh(0.8)).toBe(false)
    expect(isContextHigh(0.81)).toBe(true)
    expect(isContextHigh(null)).toBe(false)
  })

  it('formate les jetons', () => {
    expect(formatTokens(undefined)).toBe('')
    expect(formatTokens(850)).toBe('850')
    expect(formatTokens(142_300)).toBe('142k')
    expect(formatTokens(1_250_000)).toBe('1.3M')
  })

  it('compose l’étiquette du compagnon', () => {
    expect(companionLabel(agent({ tool: 'Edit', contextTokens: 142_000 }), 'tily')).toBe('tily · Edit · 142k')
    expect(companionLabel(agent({ state: AgentState.Waiting, tool: 'Edit' }), 'tily')).toBe('tily · ?')
    expect(companionLabel(agent({ state: AgentState.Done, tool: 'Edit' }), 'tily')).toBe('tily')
  })

  it('borne les sous-agents affichés', () => {
    expect(visibleSubagents(agent({ subagents: 9 }))).toBe(4)
    expect(visibleSubagents(agent())).toBe(0)
  })
})
