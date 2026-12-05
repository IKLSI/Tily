import { useEffect, useRef } from 'react'
import { buildFrame, contextScale, FRAMES_PER_SECOND, GRID_HEIGHT, GRID_WIDTH, PIXEL_SIZE, SLEEP_DELAY_SECONDS, type SpriteState, type ToolKind } from '../pixelSprite'

interface PixelCompanionProps {
  state: SpriteState
  tool: ToolKind | null
  ratio: number | null
  hue: number
}

const MAX_PIXEL_RATIO = 2
const MILLISECONDS_PER_SECOND = 1000
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function PixelCompanion({ state, tool, ratio, hue }: PixelCompanionProps) {
  const scale = contextScale(ratio)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef({ state, tool, hue })
  const stateSinceRef = useRef(0)

  useEffect(() => {
    inputRef.current = { state, tool, hue }
  }, [state, tool, hue])

  useEffect(() => {
    stateSinceRef.current = performance.now()
  }, [state])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      return
    }
    const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1)
    canvas.width = GRID_WIDTH * PIXEL_SIZE * pixelRatio
    canvas.height = GRID_HEIGHT * PIXEL_SIZE * pixelRatio
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.imageSmoothingEnabled = false

    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY)
    const startedAt = performance.now()
    let visible = true
    let lastKey = ''
    let frameHandle = 0

    const draw = (now: number) => {
      frameHandle = requestAnimationFrame(draw)
      if (!visible || document.hidden) {
        return
      }
      const current = inputRef.current
      const age = (now - stateSinceRef.current) / MILLISECONDS_PER_SECOND
      const animated = !reducedMotion.matches
      const tick = animated ? Math.floor(((now - startedAt) / MILLISECONDS_PER_SECOND) * FRAMES_PER_SECOND) : 0
      const sleeping = current.state === 'idle' && age > SLEEP_DELAY_SECONDS
      const key = [tick, current.state, current.tool, current.hue, sleeping, Math.floor(age * FRAMES_PER_SECOND)].join('|')
      if (key === lastKey) {
        return
      }
      lastKey = key
      context.clearRect(0, 0, GRID_WIDTH * PIXEL_SIZE, GRID_HEIGHT * PIXEL_SIZE)
      for (const rect of buildFrame({ ...current, tick, age, sleeping, animated })) {
        context.fillStyle = rect.color
        context.fillRect(rect.x * PIXEL_SIZE, rect.y * PIXEL_SIZE, rect.width * PIXEL_SIZE, rect.height * PIXEL_SIZE)
      }
    }
    frameHandle = requestAnimationFrame(draw)

    const observer = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
    })
    observer.observe(canvas)
    return () => {
      cancelAnimationFrame(frameHandle)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} width={GRID_WIDTH * PIXEL_SIZE} height={GRID_HEIGHT * PIXEL_SIZE} className="transition-[width,height] duration-700 ease-out" style={{ width: GRID_WIDTH * PIXEL_SIZE * scale, height: GRID_HEIGHT * PIXEL_SIZE * scale }} aria-hidden="true" />
}
