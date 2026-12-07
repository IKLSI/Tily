import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const EDGE_MARGIN_PX = 8
const GAP_PX = 8

export const useColorPopover = () => {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const button = buttonRef.current
    const popover = popoverRef.current
    if (!open || !button || !popover) {
      return
    }
    const anchor = button.getBoundingClientRect()
    const { width, height } = popover.getBoundingClientRect()
    const below = anchor.bottom + GAP_PX
    const top = below + height > window.innerHeight - EDGE_MARGIN_PX ? Math.max(EDGE_MARGIN_PX, anchor.top - GAP_PX - height) : below
    popover.style.left = `${Math.max(EDGE_MARGIN_PX, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - EDGE_MARGIN_PX - width))}px`
    popover.style.top = `${top}px`
    popover.style.visibility = 'visible'
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!popoverRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('pointerdown', handlePointerDown, true)
    }
  }, [open])

  return { open, toggle: () => setOpen((current) => !current), buttonRef, popoverRef }
}
