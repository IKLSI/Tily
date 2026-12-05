import { AgentState, type PaneAgent } from '../../bridge/messages'
import type { SpriteState } from './pixelSprite'

const FALLBACK_HUE = 145
const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i
const HEX_RADIX = 16
const MAX_CHANNEL = 255
const HUE_DEGREES = 60
const HUE_TURN = 360
const HUE_BLUE_OFFSET = 4
const HUE_GREEN_OFFSET = 2
const TOKENS_PER_THOUSAND = 1000
const TOKENS_PER_MILLION = 1_000_000

export const hueOf = (color: string): number => {
  const match = HEX_COLOR.exec(color)
  if (!match) {
    return FALLBACK_HUE
  }
  const [red, green, blue] = [match[1], match[2], match[3]].map((channel) => parseInt(channel ?? '0', HEX_RADIX) / MAX_CHANNEL) as [number, number, number]
  const max = Math.max(red, green, blue)
  const delta = max - Math.min(red, green, blue)
  if (delta === 0) {
    return 0
  }
  const sector = max === red ? ((green - blue) / delta + 6) % 6 : max === green ? (blue - red) / delta + HUE_GREEN_OFFSET : (red - green) / delta + HUE_BLUE_OFFSET
  return Math.round(sector * HUE_DEGREES) % HUE_TURN
}

export const spriteState = (agent: PaneAgent): SpriteState => {
  if (agent.interrupted) {
    return 'interrupted'
  }
  switch (agent.state) {
    case AgentState.Working:
      return 'working'
    case AgentState.Waiting:
      return 'waiting'
    case AgentState.Done:
      return 'done'
    case AgentState.Error:
      return 'error'
    default:
      return 'idle'
  }
}

export const contextRatio = (agent: PaneAgent): number | null => {
  if (!agent.contextTokens || !agent.contextWindow) {
    return null
  }
  return Math.min(1, Math.max(0, agent.contextTokens / agent.contextWindow))
}

export const formatTokens = (tokens: number | undefined): string => {
  if (tokens === undefined) {
    return ''
  }
  if (tokens >= TOKENS_PER_MILLION) {
    return `${(tokens / TOKENS_PER_MILLION).toFixed(1)}M`
  }
  return tokens >= TOKENS_PER_THOUSAND ? `${Math.round(tokens / TOKENS_PER_THOUSAND)}k` : `${tokens}`
}

const TOKENS_SUFFIX = 'tokens'
const UNKNOWN_CONTEXT = 'Contexte inconnu'

export const companionTip = (agent: PaneAgent, tabName: string): string => {
  const tokens = formatTokens(agent.contextTokens)
  return tokens ? [`${tokens} ${TOKENS_SUFFIX}`, tabName].filter(Boolean).join(' · ') : UNKNOWN_CONTEXT
}
