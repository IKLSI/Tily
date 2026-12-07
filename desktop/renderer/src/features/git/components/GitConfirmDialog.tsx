import { useRef } from 'react'
import type { GitConfirmation } from '../gitStore'
import { AlertDialog } from '../../../components/AlertDialog'
import { GIT_DANGER, GIT_SECONDARY } from '../../right-panel/components/rightPanelStyles'

const GIT_CONFIRM_WIDTH = 'w-[500px]'

interface GitConfirmDialogProps {
  confirmation: GitConfirmation
  onConfirm: () => void
  onCancel: () => void
}

export function GitConfirmDialog({ confirmation, onConfirm, onCancel }: GitConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      title={confirmation.title}
      titleTip
      width={GIT_CONFIRM_WIDTH}
      initialFocus={confirmRef}
      onCancel={onCancel}
      footer={
        <>
          <button type="button" className={`${GIT_SECONDARY} py-1.5`} data-tip="Échap" onClick={onCancel}>
            Annuler
          </button>
          <button ref={confirmRef} type="button" className={`${GIT_DANGER} py-1.5`} data-tip="Entrée" onClick={onConfirm}>
            {confirmation.confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-tily-sm text-tily-ink">{confirmation.body}</p>
      {confirmation.detail && <p className="max-h-[40vh] overflow-auto text-tily-xs whitespace-pre-line text-tily-muted">{confirmation.detail}</p>}
    </AlertDialog>
  )
}
