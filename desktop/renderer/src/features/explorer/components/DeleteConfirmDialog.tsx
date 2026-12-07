import { useRef } from 'react'
import type { DeleteRequest } from '../explorerStore'
import { AlertDialog } from '../../../components/AlertDialog'
import { BUTTON_DANGER, BUTTON_SECONDARY } from '../../../components/controlStyles'

interface DeleteConfirmDialogProps {
  request: DeleteRequest
  onConfirm: (request: DeleteRequest) => void
  onCancel: () => void
}

export function DeleteConfirmDialog({ request, onConfirm, onCancel }: DeleteConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null)
  const handleConfirm = () => onConfirm(request)

  return (
    <AlertDialog
      title={`Supprimer « ${request.name} » ?`}
      initialFocus={confirmRef}
      onCancel={onCancel}
      footer={
        <>
          <button type="button" className={BUTTON_SECONDARY} data-tip="Échap" onClick={onCancel}>
            Annuler
          </button>
          <button ref={confirmRef} type="button" className={BUTTON_DANGER} data-tip="Entrée" onClick={handleConfirm}>
            Placer dans la Corbeille
          </button>
        </>
      }
    >
      <p className="text-tily-sm text-tily-ink">{request.isDirectory ? 'Le dossier et tout son contenu seront placés dans la Corbeille.' : 'Le fichier sera placé dans la Corbeille.'}</p>
      <p className="truncate text-tily-xs text-tily-muted">{request.path}</p>
    </AlertDialog>
  )
}
