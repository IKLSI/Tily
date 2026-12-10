import { GitRefKind, type GitRefLabel } from '../../bridge/gitMessages'

const PILL_BASE_WIDTH = 22
const CHARACTER_WIDTH = 6
const ICON_WIDTH = 15
const PILL_GAP = 4
const LABELS_PADDING = 10
const OVERFLOW_BADGE_WIDTH = 28
const CONNECTOR_MIN_WIDTH = 8

export const estimatedPillWidth = (label: GitRefLabel, text: string): number =>
  PILL_BASE_WIDTH + text.length * CHARACTER_WIDTH + (label.current ? ICON_WIDTH : 0) + (label.kind === GitRefKind.Head ? 0 : ICON_WIDTH) + (label.remotes.length > 0 ? ICON_WIDTH : 0)

export const visibleRefCount = (pillWidths: number[], columnWidth: number): number => {
  const available = columnWidth - LABELS_PADDING - CONNECTOR_MIN_WIDTH
  let used = 0
  let count = 0
  for (const [index, width] of pillWidths.entries()) {
    const remaining = pillWidths.length - index - 1
    const reserved = remaining > 0 ? OVERFLOW_BADGE_WIDTH + PILL_GAP : 0
    const next = used + width + (count > 0 ? PILL_GAP : 0)
    if (next + reserved > available && count > 0) {
      break
    }
    used = next
    count += 1
  }
  return Math.max(1, Math.min(count, pillWidths.length))
}
