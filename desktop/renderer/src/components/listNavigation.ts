export const listTarget = <T,>(key: string, items: readonly T[], index: number): T | undefined | null => {
  if (key === 'ArrowDown') {
    return items[index < 0 ? 0 : Math.min(index + 1, items.length - 1)]
  }
  if (key === 'ArrowUp') {
    return items[Math.max(index - 1, 0)]
  }
  if (key === 'Home') {
    return items[0]
  }
  if (key === 'End') {
    return items.at(-1)
  }
  return null
}
