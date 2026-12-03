const OUTPUT_PREFIX = '{"type":"terminal.output","pane":"'
const PANE_MARKER = '"pane":"'
const BROADCAST_TYPES = new Set(['appearance.theme', 'appearance.changed'])
const DETACHED_PREFIXES = ['terminal.', 'link.', 'context.', 'attention.', 'agents.']

export interface HostLineSinks {
  toMain: (line: string) => void
  toWindow: (windowId: number, line: string) => void
  toAll: (line: string) => void
}

const paneOfLine = (line: string): string | null => {
  if (line.startsWith(OUTPUT_PREFIX)) {
    const end = line.indexOf('"', OUTPUT_PREFIX.length)
    return end < 0 ? null : line.slice(OUTPUT_PREFIX.length, end)
  }

  if (!line.includes(PANE_MARKER)) {
    return null
  }

  try {
    const message: unknown = JSON.parse(line)
    if (typeof message === 'object' && message !== null && 'pane' in message && typeof message.pane === 'string') {
      return message.pane
    }
  } catch {
    return null
  }

  return null
}

const typeOfLine = (line: string): string | null => {
  const match = /^\{"type":"([^"]+)"/.exec(line)
  return match?.[1] ?? null
}

export class WindowRouter {
  private readonly owners = new Map<string, number>()
  private readonly held = new Map<string, string[]>()

  isDetachedMessageAllowed(type: string): boolean {
    return DETACHED_PREFIXES.some((prefix) => type.startsWith(prefix))
  }

  route(line: string, sinks: HostLineSinks): void {
    const type = typeOfLine(line)
    if (type !== null && BROADCAST_TYPES.has(type)) {
      sinks.toAll(line)
      return
    }

    if (this.owners.size === 0 && this.held.size === 0) {
      sinks.toMain(line)
      return
    }

    const pane = paneOfLine(line)
    if (pane === null) {
      sinks.toMain(line)
      return
    }

    const buffered = this.held.get(pane)
    if (buffered) {
      buffered.push(line)
      return
    }

    const owner = this.owners.get(pane)
    if (owner === undefined) {
      sinks.toMain(line)
    } else {
      sinks.toWindow(owner, line)
    }
  }

  hold(panes: string[]): void {
    panes.forEach((pane) => this.held.set(pane, this.held.get(pane) ?? []))
  }

  assign(panes: string[], windowId: number | null): void {
    for (const pane of panes) {
      if (windowId === null) {
        this.owners.delete(pane)
      } else {
        this.owners.set(pane, windowId)
      }
    }
  }

  flush(panes: string[]): string[] {
    const lines: string[] = []
    for (const pane of panes) {
      lines.push(...(this.held.get(pane) ?? []))
      this.held.delete(pane)
    }

    return lines
  }

  claim(pane: string, windowId: number): void {
    this.owners.set(pane, windowId)
  }

  forget(pane: string): void {
    this.owners.delete(pane)
    this.held.delete(pane)
  }

  ownerOf(pane: string): number | null {
    return this.owners.get(pane) ?? null
  }

  panesOf(windowId: number): string[] {
    return [...this.owners].filter(([, owner]) => owner === windowId).map(([pane]) => pane)
  }

  releaseWindow(windowId: number): void {
    this.panesOf(windowId).forEach((pane) => this.owners.delete(pane))
  }

  reset(): void {
    this.owners.clear()
    this.held.clear()
  }
}
