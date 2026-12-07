import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { useFrameDrag } from '../../../components/useFrameDrag'
import { useGitStore } from '../gitStore'

interface GitCommitResizerProps {
  height: number | null
}

const MIN_HEIGHT_PX = 40
const MIN_LIST_PX = 80
const KEYBOARD_STEP_PX = 20
const LABEL = 'Hauteur du message de commit'

const messageFieldOf = (handle: HTMLElement): HTMLTextAreaElement => handle.parentElement?.querySelector('textarea') as HTMLTextAreaElement

const clampHeight = (handle: HTMLElement, height: number): number => {
  const list = handle.parentElement?.parentElement?.querySelector('[role="listbox"]')
  const room = (list?.clientHeight ?? 0) + messageFieldOf(handle).offsetHeight - MIN_LIST_PX
  return Math.round(Math.min(Math.max(MIN_HEIGHT_PX, room), Math.max(MIN_HEIGHT_PX, height)))
}

export function GitCommitResizer({ height }: GitCommitResizerProps) {
  const setHeight = useGitStore((store) => store.setMessageHeight)
  const drag = useFrameDrag('ns-resize', setHeight)
  const listenersRef = useRef<AbortController | null>(null)

  useEffect(() => () => listenersRef.current?.abort(), [])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    const handle = event.currentTarget
    const startY = event.clientY
    const startHeight = messageFieldOf(handle).offsetHeight
    const listeners = new AbortController()
    listenersRef.current = listeners
    const finish = () => {
      listeners.abort()
      drag.end()
    }
    window.addEventListener('pointermove', (move) => (move.buttons === 0 ? finish() : drag.move(clampHeight(handle, startHeight - (move.clientY - startY)))), { signal: listeners.signal })
    window.addEventListener('pointerup', finish, { signal: listeners.signal })
    window.addEventListener('pointercancel', finish, { signal: listeners.signal })
    drag.start()
  }
  const handleDoubleClick = () => setHeight(null)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const current = height ?? messageFieldOf(event.currentTarget).offsetHeight
    setHeight(clampHeight(event.currentTarget, current + (event.key === 'ArrowUp' ? KEYBOARD_STEP_PX : -KEYBOARD_STEP_PX)))
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={LABEL}
      data-tip={`${LABEL} : glisser pour redimensionner, double-clic pour rétablir`}
      aria-valuemin={MIN_HEIGHT_PX}
      aria-valuenow={height ?? undefined}
      tabIndex={0}
      className="group absolute inset-x-0 -top-[4px] z-10 flex h-[7px] cursor-ns-resize items-center focus-visible:outline-none"
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="h-px w-full bg-transparent group-hover:h-0.5 group-hover:bg-tily-green group-focus-visible:h-0.5 group-focus-visible:bg-tily-focus" />
    </div>
  )
}
