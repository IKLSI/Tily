import { GRAPH_LANE_COLORS, laneBar, laneFill } from './components/gitGraphStyles'

const DARK_INK_COLORS = new Set([2, 4, 6, 7])

export const authorColor = (email: string): number => {
  let hash = 2166136261
  for (const character of email.trim().toLowerCase()) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0
  }
  return hash % GRAPH_LANE_COLORS
}

export const avatarBackground = (color: number): string => laneBar(color)

export const avatarNodeFill = (color: number): string => laneFill(color)

export const avatarInk = (color: number): string => (DARK_INK_COLORS.has(color % GRAPH_LANE_COLORS) ? 'text-tily-paper' : 'text-white')

export const avatarInkFill = (color: number): string => (DARK_INK_COLORS.has(color % GRAPH_LANE_COLORS) ? 'fill-tily-paper' : 'fill-white')
