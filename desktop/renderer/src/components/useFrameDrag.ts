import { useEffect, useRef } from 'react'

export interface FrameDrag {
  start: () => void
  move: (value: number) => void
  end: () => void
  isDragging: () => boolean
}

export const useFrameDrag = (cursor: string, onChange: (value: number) => void): FrameDrag => {
  const draggingRef = useRef(false)
  const frameRef = useRef(0)
  const pendingRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current)
      if (draggingRef.current) {
        document.body.style.cursor = ''
      }
    },
    [],
  )

  const flush = () => {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = 0
    const pending = pendingRef.current
    pendingRef.current = null
    if (pending !== null) {
      onChange(pending)
    }
  }

  return {
    start: () => {
      draggingRef.current = true
      document.body.style.cursor = cursor
    },
    move: (value) => {
      pendingRef.current = value
      if (frameRef.current === 0) {
        frameRef.current = requestAnimationFrame(flush)
      }
    },
    end: () => {
      flush()
      draggingRef.current = false
      document.body.style.cursor = ''
    },
    isDragging: () => draggingRef.current,
  }
}
