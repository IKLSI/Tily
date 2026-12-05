export const PIXEL_SIZE = 5
export const GRID_WIDTH = 30
export const GRID_HEIGHT = 22
export const FRAMES_PER_SECOND = 8
export const SLEEP_DELAY_SECONDS = 5

const SCALE_MIN = 0.33
const SCALE_MAX = 0.75
const SCALE_UNKNOWN = 0.5
const BLINK_PERIOD = 24
const DONE_FACE_SECONDS = 4
const DONE_BUBBLE_START_SECONDS = 0.9
const DONE_JUMP_SECONDS = 1.6
const DONE_SPARKLE_SECONDS = 1.2
const SPARKLE_COUNT = 8
const SPARKLE_SPEED = 16
export const BODY_X = 8
export const BODY_Y = 11
const BODY_WIDTH = 12
const BUBBLE_X = 12
const TOOL_X = 21
const TOOL_Y = 12

export type SpriteState = 'idle' | 'working' | 'waiting' | 'done' | 'error' | 'interrupted'
export type ToolKind = 'bash' | 'read' | 'edit' | 'grep' | 'mcp'
type BubbleKind = 'waiting' | 'error' | 'done' | 'interrupted'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
  color: string
}

export interface FrameInput {
  state: SpriteState
  tool: ToolKind | null
  hue: number
  tick: number
  age: number
  sleeping: boolean
  animated: boolean
}

const BODY = ['...OOOOOO...', '..OBBBBBBO..', '.OBBBBBBBBO.', 'OBBBBBBBBBBO', 'OBBBBBBBBBBO', 'OBBBBBBBBBBO', 'OBBBBBBBBBBO', 'OBBBBBBBBBBO', '.OBBBBBBBBO.', '..OOOOOOOO..']

const GLYPHS: Record<BubbleKind, string[]> = {
  waiting: ['.XXX.', 'X...X', '....X', '..XX.', '..X..', '.....', '..X..'],
  error: ['..X..', '..X..', '..X..', '..X..', '..X..', '.....', '..X..'],
  done: ['.....', '....X', '...X.', 'X.X..', '.X...', '.....', '.....'],
  interrupted: ['XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX'],
}

const INK = '#14161a'
const WHITE = '#f5f7fa'
const SHADOW = 'rgba(0,0,0,.35)'
const SHINE = 'rgba(255,255,255,.35)'
const BLUE = '#94c2ff'
const SPARKLE = '#63e6be'
const SLEEP = '#a1a6ad'
const BUBBLE_FILL = '#262a2f'
const TERMINAL_FRAME = '#4a4f57'
const PAPER_LIGHT = '#e9ecf0'
const PAPER_BRIGHT = '#f8fafb'
const PAPER_LINE = '#b4b9c0'
const PAPER_EDGE = '#9aa0a8'

const DONE_EYES: Array<[number, number]> = [[2, 5], [3, 4], [4, 5], [7, 5], [8, 4], [9, 5]]
const ERROR_EYES: Array<[number, number]> = [[2, 3], [4, 3], [3, 4], [2, 5], [4, 5], [7, 3], [9, 3], [8, 4], [7, 5], [9, 5]]
const WORKING_BOB = [0, -2, -1, 0]
const DONE_BOB = [-3, -5, -3, 0]
const MCP_ORBIT: Array<[number, number]> = [[3, 1], [5, 3], [3, 5], [1, 3]]

const TOOL_KINDS: Array<[ToolKind, string[]]> = [
  ['bash', ['Bash']],
  ['read', ['Read']],
  ['edit', ['Edit', 'Write', 'MultiEdit', 'NotebookEdit']],
  ['grep', ['Grep', 'Glob', 'WebSearch']],
]
const MCP_PREFIX = 'mcp__'

export const toolKindOf = (tool: string | undefined): ToolKind | null => {
  if (!tool) {
    return null
  }
  if (tool.startsWith(MCP_PREFIX)) {
    return 'mcp'
  }
  return TOOL_KINDS.find(([, names]) => names.includes(tool))?.[0] ?? null
}

export const contextScale = (ratio: number | null): number => (ratio === null ? SCALE_UNKNOWN : SCALE_MIN + (SCALE_MAX - SCALE_MIN) * Math.min(1, Math.max(0, ratio)))

const bubbleOf = (state: SpriteState, age: number): BubbleKind | null => {
  if (state === 'waiting' || state === 'error' || state === 'interrupted') {
    return state
  }
  return state === 'done' && age > DONE_BUBBLE_START_SECONDS && age < DONE_FACE_SECONDS ? 'done' : null
}

const bubbleColor = (kind: BubbleKind, tick: number): string => {
  if (kind === 'waiting') {
    return tick % 6 < 3 ? '#ffb340' : '#ffd27a'
  }
  return { error: '#ff6961', done: '#63e6be', interrupted: '#98989d' }[kind]
}

export const buildFrame = (input: FrameInput): Rect[] => {
  const { state, tool, hue, tick, age, sleeping, animated } = input
  const rects: Rect[] = []
  const paint = (x: number, y: number, width: number, height: number, color: string) => {
    rects.push({ x: Math.round(x), y: Math.round(y), width, height, color })
  }
  const saturation = state === 'interrupted' ? 8 : state === 'error' ? 70 : 58
  const bodyHue = state === 'error' ? 4 : hue
  const outline = `hsl(${bodyHue} ${saturation}% 22%)`
  const fill = `hsl(${bodyHue} ${saturation * 0.8}% 52%)`
  const jumpStep = Math.floor(age * FRAMES_PER_SECOND)
  let offsetX = 0
  let offsetY = 0
  if (state === 'idle' || state === 'waiting') {
    offsetY = sleeping ? (tick % 8 < 4 ? 0 : 1) : tick % 4 < 2 ? 0 : 1
  } else if (state === 'working') {
    offsetY = WORKING_BOB[tick % WORKING_BOB.length] ?? 0
  } else if (state === 'done' && age < DONE_JUMP_SECONDS) {
    offsetY = DONE_BOB[jumpStep % DONE_BOB.length] ?? 0
  } else if (state === 'error') {
    offsetX = tick % 2 ? 1 : -1
  } else if (state === 'interrupted') {
    offsetY = 1
  }

  paint(BODY_X + 1, BODY_Y + 10, 10, 1, SHADOW)
  BODY.forEach((row, rowIndex) => {
    for (let column = 0; column < BODY_WIDTH; column++) {
      const cell = row[column]
      if (cell === '.') {
        continue
      }
      paint(BODY_X + offsetX + column, BODY_Y + offsetY + rowIndex, 1, 1, cell === 'O' ? outline : fill)
    }
  })
  paint(BODY_X + offsetX + 2, BODY_Y + offsetY + 2, 1, 1, SHINE)

  const face = (x: number, y: number, width: number, height: number, color: string) => paint(BODY_X + offsetX + x, BODY_Y + offsetY + y, width, height, color)
  const blink = animated && tick % BLINK_PERIOD === BLINK_PERIOD - 1
  if (sleeping) {
    face(3, 5, 2, 1, INK)
    face(7, 5, 2, 1, INK)
    face(5, 8, 2, 1, INK)
  } else if (state === 'done' && age < DONE_FACE_SECONDS) {
    DONE_EYES.forEach(([x, y]) => face(x, y, 1, 1, INK))
    face(4, 7, 1, 1, INK)
    face(5, 8, 2, 1, INK)
    face(7, 7, 1, 1, INK)
  } else if (state === 'error') {
    ERROR_EYES.forEach(([x, y]) => face(x, y, 1, 1, INK))
    face(4, 8, 1, 1, INK)
    face(5, 7, 1, 1, INK)
    face(6, 8, 1, 1, INK)
    face(7, 7, 1, 1, INK)
  } else if (state === 'interrupted') {
    face(3, 5, 2, 1, WHITE)
    face(7, 5, 2, 1, WHITE)
    face(3, 4, 2, 1, INK)
    face(7, 4, 2, 1, INK)
    face(5, 8, 2, 1, INK)
  } else {
    const pupilX = state === 'working' ? 1 : state === 'waiting' ? (tick % 8 < 4 ? 0 : 1) : (tick >> 3) % 2
    const pupilY = state === 'waiting' ? 0 : 1
    if (blink) {
      face(3, 5, 2, 1, INK)
      face(7, 5, 2, 1, INK)
    } else {
      face(3, 4, 2, 2, WHITE)
      face(7, 4, 2, 2, WHITE)
      face(3 + pupilX, 4 + pupilY, 1, 1, INK)
      face(7 + pupilX, 4 + pupilY, 1, 1, INK)
    }
    if (state === 'working') {
      face(4, 7, 1, 1, INK)
      face(5, 8, 2, 1, INK)
      face(7, 7, 1, 1, INK)
    } else if (state === 'waiting') {
      face(5, 7, 2, 2, INK)
    } else {
      face(5, 8, 2, 1, INK)
    }
  }

  if (state === 'working' && tool) {
    paintTool(paint, tool, tick)
  }

  const bubble = bubbleOf(state, age)
  if (bubble) {
    const color = bubbleColor(bubble, tick)
    paint(BUBBLE_X - 2, 0, 9, 11, color)
    paint(BUBBLE_X - 1, 1, 7, 9, BUBBLE_FILL)
    paint(BUBBLE_X + 1, 11, 3, 1, color)
    GLYPHS[bubble].forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === 'X') {
          paint(BUBBLE_X + column, 2 + rowIndex, 1, 1, color)
        }
      }
    })
  }

  if (state === 'done' && age < DONE_SPARKLE_SECONDS && animated) {
    for (let index = 0; index < SPARKLE_COUNT; index++) {
      const angle = (index * Math.PI) / (SPARKLE_COUNT / 2)
      const radius = age * SPARKLE_SPEED
      paint(BODY_X + 6 + Math.cos(angle) * radius, BODY_Y + 4 + Math.sin(angle) * radius, 1, 1, SPARKLE)
    }
  }

  if (sleeping) {
    const step = (tick >> 1) % 4
    paint(BODY_X + 11 + step, BODY_Y - 1 - step, 3, 1, SLEEP)
    paint(BODY_X + 13 + step, BODY_Y - step, 1, 1, SLEEP)
    paint(BODY_X + 11 + step, BODY_Y - step + 1, 3, 1, SLEEP)
  }
  return rects
}

type Painter = (x: number, y: number, width: number, height: number, color: string) => void

const paintTool = (paint: Painter, tool: ToolKind, tick: number) => {
  const x = TOOL_X
  const y = TOOL_Y + (tick % 2 ? 0 : -1)
  if (tool === 'bash') {
    paint(x, y, 8, 6, '#0f1114')
    paint(x, y, 8, 1, TERMINAL_FRAME)
    paint(x, y + 5, 8, 1, TERMINAL_FRAME)
    paint(x, y, 1, 6, TERMINAL_FRAME)
    paint(x + 7, y, 1, 6, TERMINAL_FRAME)
    paint(x + 1, y + 2, 1, 1, '#32d74b')
    paint(x + 2, y + 3, 1, 1, '#32d74b')
    paint(x + 1, y + 4, 1, 1, '#32d74b')
    if (tick % 4 < 2) {
      paint(x + 4, y + 4, 2, 1, '#d6d9de')
    } else {
      paint(x + 4, y + 2, 3, 1, '#cbcfd4')
    }
  } else if (tool === 'read') {
    paint(x, y, 4, 6, PAPER_LIGHT)
    paint(x + 4, y, 4, 6, PAPER_BRIGHT)
    paint(x + 3, y, 1, 6, PAPER_EDGE)
    paint(x + 1, y + 1, 2, 1, PAPER_LINE)
    paint(x + 1, y + 3, 2, 1, PAPER_LINE)
    paint(x + 5, y + 1, 2, 1, PAPER_LINE)
    paint(x + 5, y + 3, 2, 1, PAPER_LINE)
    if (tick % 4 >= 2) {
      paint(x + 4, y, 3, 6, '#d5d9de')
      paint(x + 4, y, 1, 6, PAPER_EDGE)
    }
  } else if (tool === 'edit') {
    paint(x, y, 6, 7, '#f1f3f5')
    const written = tick % 6
    for (let line = 0; line < Math.min(3, Math.ceil(written / 2)); line++) {
      paint(x + 1, y + 1 + line * 2, Math.min(4, written - line * 2 + 1), 1, PAPER_EDGE)
    }
    const penX = x + 1 + (tick % 4)
    const penY = y + 1 + Math.min(2, Math.floor(written / 2)) * 2
    paint(penX, penY, 1, 1, INK)
    paint(penX + 1, penY - 1, 1, 1, '#ffd60a')
    paint(penX + 2, penY - 2, 1, 1, '#ffd60a')
    paint(penX + 3, penY - 3, 1, 1, '#ff6961')
  } else if (tool === 'grep') {
    const lensX = x + (tick % 4 < 2 ? 0 : 1)
    const lensY = y + (tick % 6 < 3 ? 0 : 1)
    paint(lensX + 1, lensY, 3, 1, BLUE)
    paint(lensX + 1, lensY + 4, 3, 1, BLUE)
    paint(lensX, lensY + 1, 1, 3, BLUE)
    paint(lensX + 4, lensY + 1, 1, 3, BLUE)
    paint(lensX + 1, lensY + 1, 3, 3, 'rgba(148,194,255,.25)')
    paint(lensX + 5, lensY + 5, 1, 1, BLUE)
    paint(lensX + 6, lensY + 6, 1, 1, BLUE)
    paint(lensX + 7, lensY + 7, 1, 1, BLUE)
  } else {
    paint(x + 2, y, 3, 1, BLUE)
    paint(x + 1, y + 1, 1, 1, BLUE)
    paint(x + 5, y + 1, 1, 1, BLUE)
    paint(x, y + 2, 1, 3, BLUE)
    paint(x + 6, y + 2, 1, 3, BLUE)
    paint(x + 1, y + 5, 1, 1, BLUE)
    paint(x + 5, y + 5, 1, 1, BLUE)
    paint(x + 2, y + 6, 3, 1, BLUE)
    paint(x + 3, y + 3, 1, 1, '#d6d9de')
    const [orbitX, orbitY] = MCP_ORBIT[tick % MCP_ORBIT.length] ?? [3, 1]
    paint(x + orbitX, y + orbitY, 1, 1, '#d6d9de')
  }
}
