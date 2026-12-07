import type { KeyboardEvent } from 'react'
import { clamp } from '../../../model/colorMath'
import { useSliderDrag } from './useSliderDrag'

interface HueSliderProps {
  hue: number
  onChange: (hue: number) => void
}

const HUE_MAX = 360
const STEP = 2
const LARGE_STEP = 15
const RAINBOW = 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)'

export function HueSlider({ hue, onChange }: HueSliderProps) {
  const drag = useSliderDrag(({ x }) => onChange(x * HUE_MAX))

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0
    if (direction === 0) {
      return
    }
    event.preventDefault()
    onChange(clamp(hue + direction * (event.shiftKey ? LARGE_STEP : STEP), 0, HUE_MAX))
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Teinte"
      aria-valuemin={0}
      aria-valuemax={HUE_MAX}
      aria-valuenow={Math.round(hue)}
      className="relative h-[12px] w-full cursor-pointer touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-tily-ink/60"
      style={{ backgroundImage: RAINBOW }}
      onKeyDown={handleKeyDown}
      {...drag}
    >
      <span
        className="pointer-events-none absolute top-1/2 h-[16px] w-[16px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.45),0_1px_4px_rgb(0_0_0/0.5)]"
        style={{ left: `${(hue / HUE_MAX) * 100}%`, backgroundColor: `hsl(${hue} 100% 50%)` }}
      />
    </div>
  )
}
