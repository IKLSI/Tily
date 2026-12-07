import type { KeyboardEvent } from 'react'
import { clamp, type Hsv } from '../../../model/colorMath'
import { useSliderDrag } from './useSliderDrag'

interface SaturationSquareProps {
  hsv: Hsv
  onChange: (saturation: number, value: number) => void
}

const STEP = 0.02
const LARGE_STEP = 0.1
const PERCENT = 100

const ARROW_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
}

export function SaturationSquare({ hsv, onChange }: SaturationSquareProps) {
  const drag = useSliderDrag(({ x, y }) => onChange(x, 1 - y))

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = ARROW_DELTAS[event.key]
    if (!delta) {
      return
    }
    event.preventDefault()
    const step = event.shiftKey ? LARGE_STEP : STEP
    onChange(clamp(hsv.saturation + delta[0] * step, 0, 1), clamp(hsv.value + delta[1] * step, 0, 1))
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Saturation et luminosité"
      aria-valuetext={`Saturation ${Math.round(hsv.saturation * PERCENT)} %, luminosité ${Math.round(hsv.value * PERCENT)} %`}
      aria-valuenow={Math.round(hsv.saturation * PERCENT)}
      className="relative h-[140px] w-full cursor-crosshair touch-none rounded-tily-sm outline-none focus-visible:ring-2 focus-visible:ring-tily-ink/60"
      style={{
        backgroundColor: `hsl(${hsv.hue} 100% 50%)`,
        backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
      }}
      onKeyDown={handleKeyDown}
      {...drag}
    >
      <span
        className="pointer-events-none absolute h-[14px] w-[14px] -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.45),0_1px_4px_rgb(0_0_0/0.5)]"
        style={{ left: `${hsv.saturation * PERCENT}%`, bottom: `${hsv.value * PERCENT}%` }}
      />
    </div>
  )
}
