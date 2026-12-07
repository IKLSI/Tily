import type { MouseEvent, PointerEvent, ReactNode } from 'react'
import { DialogLayer, DialogPlacement } from './dialogLayout'

interface DialogBackdropProps {
  layer?: DialogLayer
  placement?: DialogPlacement
  onDismiss?: () => void
  keepFocus?: boolean
  children: ReactNode
}

export function DialogBackdrop({ layer = DialogLayer.Panel, placement = DialogPlacement.Top, onDismiss, keepFocus = false, children }: DialogBackdropProps) {
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onDismiss?.()
    }
  }

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && keepFocus) {
      event.preventDefault()
    }
  }

  return (
    <div className={`absolute inset-0 ${layer} flex justify-center bg-tily-scrim backdrop-blur-[3px] ${placement}`} onPointerDown={handlePointerDown} onMouseDown={handleMouseDown}>
      {children}
    </div>
  )
}
