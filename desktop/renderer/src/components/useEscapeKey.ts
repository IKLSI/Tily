import { useEffect, useRef } from 'react'

interface EscapeKeyOptions {
  enabled?: boolean
  skipHandled?: boolean
}

export const useEscapeKey = (onEscape: () => void, { enabled = true, skipHandled = false }: EscapeKeyOptions = {}): void => {
  const handlerRef = useRef(onEscape)
  useEffect(() => {
    handlerRef.current = onEscape
  })

  useEffect(() => {
    if (!enabled) {
      return
    }
    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !(skipHandled && event.defaultPrevented)) {
        event.preventDefault()
        handlerRef.current()
      }
    }
    document.addEventListener('keydown', handleDocumentKeyDown)
    return () => document.removeEventListener('keydown', handleDocumentKeyDown)
  }, [enabled, skipHandled])
}
