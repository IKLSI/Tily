import type { PointerEvent } from 'react'
import { clamp } from '../../../model/colorMath'

export interface SliderPosition {
  x: number
  y: number
}

export const useSliderDrag = (onMove: (position: SliderPosition) => void) => {
  const report = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    onMove({
      x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
      y: clamp((event.clientY - bounds.top) / bounds.height, 0, 1),
    })
  }
  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    event.preventDefault()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    report(event)
  }
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      report(event)
    }
  }
  return { onPointerDown: handlePointerDown, onPointerMove: handlePointerMove }
}
