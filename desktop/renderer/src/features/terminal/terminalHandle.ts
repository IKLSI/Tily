import type { IMarker, Terminal } from '@xterm/xterm'
import type { FitAddon } from '@xterm/addon-fit'
import type { WebglAddon } from '@xterm/addon-webgl'
import type { SerializeAddon } from '@xterm/addon-serialize'
import type { SearchAddon } from '@xterm/addon-search'

export enum Renderer {
  WebGl = 'webgl',
  Dom = 'dom',
}

interface TerminalSize {
  cols: number
  rows: number
}

interface TextChunk {
  end: IMarker
  text: string
}

export interface TerminalHandle {
  paneId: string
  terminal: Terminal
  fit: FitAddon
  serializer: SerializeAddon
  search: SearchAddon
  renderer: Renderer
  rendererAddon?: WebglAddon
  shownAt: number
  started: boolean
  unackedChars: number
  dirty: boolean
  chunks: TextChunk[]
  pendingResize?: TerminalSize
  resizeTimer?: ReturnType<typeof setTimeout>
  keyHandler?: (event: KeyboardEvent) => boolean
}
