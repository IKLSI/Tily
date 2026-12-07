import { useRef } from 'react'
import { AlertDialog } from '../../../components/AlertDialog'
import type { CloseConfirmation } from '../../../stores/uiStore'
import { InfoTip } from '../../../components/InfoTip'
import { BUTTON_DANGER, BUTTON_SECONDARY } from '../../../components/controlStyles'

interface CloseConfirmDialogProps {
  confirmation: CloseConfirmation
  onConfirm: () => void
  onCancel: () => void
}

export function CloseConfirmDialog({ confirmation, onConfirm, onCancel }: CloseConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      title={confirmation.title}
      width="w-[520px]"
      initialFocus={confirmRef}
      onCancel={onCancel}
      footer={
        <>
          <button type="button" className={BUTTON_SECONDARY} data-tip="Échap" onClick={onCancel}>
            Annuler
          </button>
          <button ref={confirmRef} type="button" className={BUTTON_DANGER} data-tip="Entrée" onClick={onConfirm}>
            {confirmation.confirmLabel ?? 'Arrêter et fermer'}
          </button>
        </>
      }
    >
      <span className="flex items-center gap-1.5">
        <p className="text-tily-sm text-tily-warning">Ces programmes seront arrêtés de force.</p>
        <InfoTip text="Avec tout leur arbre de processus." />
      </span>
      <ul className="flex flex-col divide-y divide-tily-line rounded-tily-sm border border-tily-line bg-tily-paper">
        {confirmation.panes.map((pane) => (
          <li key={pane.paneId} className="flex items-baseline gap-3 px-3 py-1.5">
            <span className="min-w-0 flex-1 truncate text-tily-sm text-tily-ink">{pane.label}</span>
            <span className="max-w-[50%] shrink-0 truncate text-tily-xs text-tily-muted">{pane.processes.join(', ')}</span>
          </li>
        ))}
      </ul>
    </AlertDialog>
  )
}
