export const onlyLive = <T>(states: Record<string, T>, livePaneIds: ReadonlySet<string>): Record<string, T> => {
  const kept = Object.entries(states).filter(([paneId]) => livePaneIds.has(paneId))
  return kept.length === Object.keys(states).length ? states : Object.fromEntries(kept)
}
