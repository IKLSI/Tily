import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const TIP_ATTRIBUTE = 'data-tip'
const CLICK_ATTRIBUTE = 'data-tip-click'
const ELLIPSIS = 'ellipsis'
const OVERFLOW_SEARCH_DEPTH = 3
const SHOW_DELAY_MS = 250
const GAP_PX = 6
const EDGE_MARGIN_PX = 8

interface TooltipState {
  text: string
  x: number
  y: number
  above: boolean
}

const tipTargetOf = (target: EventTarget | null): HTMLElement | null => (target instanceof Element ? target.closest<HTMLElement>(`[${TIP_ATTRIBUTE}]`) : null)

const truncatedTargetOf = (target: EventTarget | null): HTMLElement | null => {
  let element = target instanceof HTMLElement ? target : null
  for (let depth = 0; element && depth < OVERFLOW_SEARCH_DEPTH; depth += 1) {
    if (element.scrollWidth > element.clientWidth && getComputedStyle(element).textOverflow === ELLIPSIS) {
      return element
    }
    element = element.parentElement
  }
  return null
}

const placeFor = (element: HTMLElement, text: string): TooltipState => {
  const rect = element.getBoundingClientRect()
  const above = rect.bottom + GAP_PX > window.innerHeight - 40
  return { text, x: rect.left + rect.width / 2, y: above ? rect.top - GAP_PX : rect.bottom + GAP_PX, above }
}

export function Tooltip() {
  const [state, setState] = useState<TooltipState | null>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    if (!bubble || !state) {
      return
    }
    const width = bubble.offsetWidth
    const left = Math.min(Math.max(state.x - width / 2, EDGE_MARGIN_PX), window.innerWidth - EDGE_MARGIN_PX - width)
    bubble.style.left = `${left}px`
    bubble.style.visibility = 'visible'
  }, [state])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let current: HTMLElement | null = null
    const hide = () => {
      clearTimeout(timer)
      current = null
      setState(null)
    }
    const show = (element: HTMLElement, text: string | null) => {
      if (!text || element === current) {
        return
      }
      clearTimeout(timer)
      current = element
      timer = setTimeout(() => setState(placeFor(element, text)), SHOW_DELAY_MS)
    }
    const handlePointerOver = (event: PointerEvent) => {
      const tipped = event.buttons === 0 ? tipTargetOf(event.target) : null
      const truncated = event.buttons === 0 && !tipped ? truncatedTargetOf(event.target) : null
      if (tipped) {
        show(tipped, tipped.getAttribute(TIP_ATTRIBUTE))
      } else if (truncated) {
        show(truncated, truncated.innerText)
      } else {
        hide()
      }
    }
    const handleFocusIn = (event: FocusEvent) => {
      const element = tipTargetOf(event.target)
      if (element && element.matches(':focus-visible')) {
        show(element, element.getAttribute(TIP_ATTRIBUTE))
      }
    }
    const handleClick = (event: MouseEvent) => {
      const element = tipTargetOf(event.target)
      const text = element?.getAttribute(TIP_ATTRIBUTE)
      if (element?.hasAttribute(CLICK_ATTRIBUTE) && text) {
        clearTimeout(timer)
        current = element
        setState(placeFor(element, text))
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hide()
      }
    }
    document.addEventListener('pointerover', handlePointerOver)
    document.addEventListener('pointerdown', hide)
    document.addEventListener('click', handleClick)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', hide)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', hide, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerover', handlePointerOver)
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('click', handleClick)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', hide)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  if (!state) {
    return null
  }
  return (
    <div
      ref={bubbleRef}
      role="tooltip"
      className="pointer-events-none fixed z-50 max-w-[360px] rounded-tily-sm border border-tily-line bg-tily-raised px-2 py-1 text-tily-xs leading-snug break-words w-max text-tily-ink shadow-tily-popover"
      style={{ left: 0, top: state.y, visibility: 'hidden', transform: state.above ? 'translateY(-100%)' : undefined }}
    >
      {state.text.split('\n').map((line, index) => (
        <p key={index} className={index === 0 ? undefined : 'mt-1 text-tily-muted'}>
          {line}
        </p>
      ))}
    </div>
  )
}
