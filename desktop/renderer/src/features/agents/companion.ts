import { AgentState, type PaneAgent } from '../../bridge/messages'

export enum CompanionShape {
  Round = 'round',
  Triangle = 'triangle',
  Square = 'square',
  Hexagon = 'hexagon',
  Pentagon = 'pentagon',
}

const SHAPES = [CompanionShape.Round, CompanionShape.Triangle, CompanionShape.Square, CompanionShape.Hexagon, CompanionShape.Pentagon]
const HASH_MULTIPLIER = 31
const SIZE_MIN = 36
const SIZE_MAX = 58
const SIZE_UNKNOWN = 44
const HIGH_CONTEXT_RATIO = 0.8
const TOKENS_PER_THOUSAND = 1000
const SUBAGENT_DISPLAY_MAX = 4

export const shapeOf = (paneId: string): CompanionShape => {
  let hash = 0
  for (const character of paneId) {
    hash = (hash * HASH_MULTIPLIER + character.charCodeAt(0)) >>> 0
  }
  return SHAPES[hash % SHAPES.length] ?? CompanionShape.Round
}

export const contextRatio = (agent: PaneAgent): number | null => {
  if (!agent.contextTokens || !agent.contextWindow) {
    return null
  }
  return Math.min(1, Math.max(0, agent.contextTokens / agent.contextWindow))
}

export const companionSize = (ratio: number | null): number => (ratio === null ? SIZE_UNKNOWN : Math.round(SIZE_MIN + (SIZE_MAX - SIZE_MIN) * ratio))

export const isContextHigh = (ratio: number | null): boolean => ratio !== null && ratio > HIGH_CONTEXT_RATIO

const TOKENS_PER_MILLION = 1_000_000

export const formatTokens = (tokens: number | undefined): string => {
  if (tokens === undefined) {
    return ''
  }
  if (tokens >= TOKENS_PER_MILLION) {
    return `${(tokens / TOKENS_PER_MILLION).toFixed(1)}M`
  }
  return tokens >= TOKENS_PER_THOUSAND ? `${Math.round(tokens / TOKENS_PER_THOUSAND)}k` : `${tokens}`
}

export const companionLabel = (agent: PaneAgent, name: string): string =>
  [name, agent.state === AgentState.Waiting ? '?' : agent.state === AgentState.Working ? agent.tool : '', formatTokens(agent.contextTokens)].filter(Boolean).join(' · ')

export const visibleSubagents = (agent: PaneAgent): number => Math.min(agent.subagents ?? 0, SUBAGENT_DISPLAY_MAX)
