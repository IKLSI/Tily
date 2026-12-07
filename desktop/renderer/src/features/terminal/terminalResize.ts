import { bridge } from '../../bridge/bridge'
import type { TerminalHandle } from './terminalHandle'

export const RESIZE_SEND_DELAY_MS = 100

export const sendPendingResize = (handle: TerminalHandle): void => {
  clearTimeout(handle.resizeTimer)
  handle.resizeTimer = undefined
  const size = handle.pendingResize
  handle.pendingResize = undefined
  if (size) {
    bridge.send({ type: 'terminal.resize', pane: handle.paneId, cols: size.cols, rows: size.rows })
  }
}

export const queueResize = (handle: TerminalHandle, cols: number, rows: number): void => {
  handle.pendingResize = { cols, rows }
  handle.resizeTimer ??= setTimeout(() => sendPendingResize(handle), RESIZE_SEND_DELAY_MS)
}

export const dropPendingResize = (handle: TerminalHandle): void => {
  clearTimeout(handle.resizeTimer)
  handle.resizeTimer = undefined
  handle.pendingResize = undefined
}
