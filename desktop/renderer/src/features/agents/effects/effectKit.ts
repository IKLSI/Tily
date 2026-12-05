const FALLBACK_RGB: [number, number, number] = [255, 255, 255]

export const hexToRgb = (hex: string): [number, number, number] => {
  const digits = hex.trim().replace(/^#/, '')
  const full = digits.length === 3 ? digits.split('').map((digit) => digit + digit).join('') : digits
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    return FALLBACK_RGB
  }
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16)) as [number, number, number]
}

export const EFFECT_MS = 2000
export const EASE_OUT = 'cubic-bezier(.16, 1, .3, 1)'

const LAYER_ID = 'tily-attention-effects'
const MAX_STEP = 4
export const FRAME_MS = 16.67
const FADE_SHARE = 0.25

type CanvasDraw = (progress: number, step: number, fade: number) => void

export const easeOut = (progress: number): number => 1 - (1 - progress) ** 4

export const easedFrames = (frames: Keyframe[]): Keyframe[] => frames.map((frame) => ({ easing: EASE_OUT, ...frame }))

export const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min)

export const pick = <T>(list: ArrayLike<T>): T => list[Math.floor(Math.random() * list.length)] as T

const mixRgb = (rgb: number[], target: number[], ratio: number): string => `rgb(${rgb.map((channel, index) => Math.round(channel + ((target[index] ?? channel) - channel) * ratio)).join(' ')})`

export const shadesOf = (color: string): string[] => [color, mixRgb(hexToRgb(color), [255, 255, 255], 0.5), mixRgb(hexToRgb(color), [0, 0, 0], 0.35)]

export const inverseOf = (color: string): string => `rgb(${hexToRgb(color).map((channel) => 255 - channel).join(' ')})`

const effectLayer = (): HTMLElement => {
  const existing = document.getElementById(LAYER_ID)
  if (existing) {
    return existing
  }
  const layer = document.createElement('div')
  layer.id = LAYER_ID
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'fixed', inset: '0', zIndex: '2147483000', pointerEvents: 'none', overflow: 'hidden' })
  document.body.append(layer)
  return layer
}

export const spawnOverlay = <K extends keyof HTMLElementTagNameMap>(tag: K, style: Partial<CSSStyleDeclaration>): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag)
  Object.assign(element.style, style)
  effectLayer().append(element)
  return element
}

export const appRoot = (): HTMLElement | null => document.getElementById('root')

export const removeWhenDone = (element: HTMLElement, animation: Animation): void => {
  void animation.finished.then(() => element.remove()).catch(() => element.remove())
}

export const effectRunning = (): boolean => (document.getElementById(LAYER_ID)?.childElementCount ?? 0) > 0

export interface CanvasLayer {
  context: CanvasRenderingContext2D
  width: number
  height: number
  isOpen: () => boolean
  close: () => void
}

export const openCanvasLayer = (): CanvasLayer | null => {
  const canvas = spawnOverlay('canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%' })
  const ratio = window.devicePixelRatio || 1
  const width = innerWidth
  const height = innerHeight
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const context = canvas.getContext('2d')
  if (!context) {
    canvas.remove()
    return null
  }
  context.scale(ratio, ratio)
  const handleResize = () => canvas.remove()
  window.addEventListener('resize', handleResize)
  return {
    context,
    width,
    height,
    isOpen: () => canvas.isConnected,
    close: () => {
      window.removeEventListener('resize', handleResize)
      canvas.remove()
    },
  }
}

export const animateCanvas = (duration: number, setup: (context: CanvasRenderingContext2D, width: number, height: number) => CanvasDraw): void => {
  const layer = openCanvasLayer()
  if (!layer) {
    return
  }
  const draw = setup(layer.context, layer.width, layer.height)
  const start = performance.now()
  let previous = start
  const frame = (now: number) => {
    const elapsed = now - start
    if (elapsed >= duration || !layer.isOpen()) {
      layer.close()
      return
    }
    const step = Math.min(MAX_STEP, (now - previous) / FRAME_MS)
    previous = now
    draw(elapsed / duration, step, 1 - easeOut(Math.max(0, 1 - (duration - elapsed) / (duration * FADE_SHARE))))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
