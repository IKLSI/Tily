import { WebglAddon } from '@xterm/addon-webgl'
import { Renderer, type TerminalHandle } from './terminalHandle'

const MAX_WEBGL_CONTEXTS = 14
const HIDDEN_WEBGL_CONTEXTS = 4

let webglUnavailable = false

const isShown = (handle: TerminalHandle): boolean => handle.terminal.element?.isConnected === true

const releaseRenderer = (handle: TerminalHandle): void => {
  handle.rendererAddon?.dispose()
  handle.rendererAddon = undefined
  handle.renderer = Renderer.Dom
}

const loadWebgl = (handle: TerminalHandle): void => {
  releaseRenderer(handle)
  try {
    const webgl = new WebglAddon()
    webgl.onContextLoss(() => {
      if (handle.rendererAddon === webgl) {
        releaseRenderer(handle)
      }
    })
    handle.terminal.loadAddon(webgl)
    handle.rendererAddon = webgl
    handle.renderer = Renderer.WebGl
  } catch {
    webglUnavailable = true
  }
}

const releaseLeastRecentlyShownWebgl = (handles: Iterable<TerminalHandle>): void => {
  const withWebgl = [...handles].filter((handle) => handle.renderer === Renderer.WebGl)
  const hidden = withWebgl.filter((handle) => !isShown(handle))
  const shownCount = withWebgl.length - hidden.length
  const hiddenKept = Math.max(0, Math.min(HIDDEN_WEBGL_CONTEXTS, MAX_WEBGL_CONTEXTS - shownCount))
  hidden
    .sort((left, right) => right.shownAt - left.shownAt)
    .slice(hiddenKept)
    .forEach(releaseRenderer)
}

export const showWithGpu = (handle: TerminalHandle, handles: Iterable<TerminalHandle>): void => {
  handle.shownAt = performance.now()
  if (handle.renderer !== Renderer.WebGl && !webglUnavailable) {
    loadWebgl(handle)
    releaseLeastRecentlyShownWebgl(handles)
  }
}
