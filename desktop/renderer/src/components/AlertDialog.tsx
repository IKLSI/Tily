import { DialogBackdrop } from './DialogBackdrop'
import { DialogLayer } from './dialogLayout'
import { useEffect, type ReactNode, type RefObject } from 'react'
import { keepTabInside } from './focusTrap'
import { useEscapeKey } from './useEscapeKey'

const DEFAULT_WIDTH = 'w-[480px]'

interface AlertDialogProps {
  title: string
  titleTip?: boolean
  width?: string
  initialFocus?: RefObject<HTMLElement | null>
  onCancel: () => void
  dismissOnBackdrop?: boolean
  footer: ReactNode
  children: ReactNode
}

export function AlertDialog({ title, titleTip = false, width = DEFAULT_WIDTH, initialFocus, onCancel, dismissOnBackdrop = true, footer, children }: AlertDialogProps) {
  useEscapeKey(onCancel)

  useEffect(() => {
    initialFocus?.current?.focus()
  }, [initialFocus])

  return (
    <DialogBackdrop layer={DialogLayer.Alert} onDismiss={dismissOnBackdrop ? onCancel : undefined}>
      <div role="alertdialog" aria-label={title} className={`flex max-h-[76vh] ${width} max-w-[94vw] flex-col rounded-tily-lg border border-tily-line bg-tily-raised shadow-tily-dialog`} onKeyDown={keepTabInside}>
        <div className="flex items-center justify-between gap-3 border-b border-tily-line px-4 py-3">
          <h2 className="min-w-0 truncate text-tily-lg font-semibold text-tily-ink" data-tip={titleTip ? title : undefined}>
            {title}
          </h2>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">{children}</div>
        <div className="flex items-center justify-end gap-2 border-t border-tily-line px-4 py-3">{footer}</div>
      </div>
    </DialogBackdrop>
  )
}
