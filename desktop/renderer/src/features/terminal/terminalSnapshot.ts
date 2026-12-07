import type { TerminalHandle } from './terminalHandle'

const CHUNK_SEPARATOR = '\x1b[0m\r\n'

export const forgetChunks = (handle: TerminalHandle): void => {
  handle.chunks.forEach((chunk) => chunk.end.dispose())
  handle.chunks = []
}

const firstUncachedLine = (handle: TerminalHandle, scrollbackLines: number): number => {
  const { terminal } = handle
  handle.chunks = handle.chunks.filter((chunk) => !chunk.end.isDisposed)
  const last = handle.chunks.at(-1)
  return last ? last.end.line + 1 : Math.max(0, terminal.buffer.normal.length - terminal.rows - scrollbackLines)
}

export const cacheStableLines = (handle: TerminalHandle, maxLines: number, scrollbackLines: number): boolean => {
  const { terminal } = handle
  const buffer = terminal.buffer.normal
  if (terminal.buffer.active !== buffer) {
    return false
  }
  const start = firstUncachedLine(handle, scrollbackLines)
  const stableEnd = buffer.baseY - 1
  let end = Math.min(stableEnd, start + maxLines - 1)
  while (end >= start && buffer.getLine(end + 1)?.isWrapped) {
    end--
  }
  if (end < start) {
    return false
  }
  const marker = terminal.registerMarker(end - buffer.baseY - buffer.cursorY)
  if (!marker) {
    return false
  }
  handle.chunks.push({ end: marker, text: handle.serializer.serialize({ range: { start, end }, excludeAltBuffer: true, excludeModes: true }) })
  return end < stableEnd
}

export const snapshotOf = (handle: TerminalHandle, scrollbackLines: number): string => {
  const { terminal, serializer } = handle
  if (terminal.buffer.active !== terminal.buffer.normal) {
    return serializer.serialize({ scrollback: scrollbackLines, excludeModes: true })
  }
  cacheStableLines(handle, Number.MAX_SAFE_INTEGER, scrollbackLines)
  const tail = serializer.serialize({ range: { start: firstUncachedLine(handle, scrollbackLines), end: terminal.buffer.normal.length - 1 }, excludeAltBuffer: true, excludeModes: true })
  return [...handle.chunks.map((chunk) => chunk.text), tail].join(CHUNK_SEPARATOR)
}
