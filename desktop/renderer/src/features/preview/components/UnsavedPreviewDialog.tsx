import { useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { folderName } from '../../../model/session'
import { cancelPendingAction, discardBeforePendingAction, saveBeforePendingAction } from '../previewEdit'
import { usePreviewStore } from '../previewStore'
import { AlertDialog } from '../../../components/AlertDialog'
import { BUTTON_DANGER, BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../components/controlStyles'

export function UnsavedPreviewDialog() {
  const { path, saving } = usePreviewStore(useShallow((store) => ({ path: store.path, saving: store.edit?.saving ?? false })))
  const saveRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      title={`Enregistrer « ${path ? folderName(path) : ''} » ?`}
      initialFocus={saveRef}
      onCancel={cancelPendingAction}
      footer={
        <>
          <button type="button" className={BUTTON_SECONDARY} data-tip="Échap" onClick={cancelPendingAction}>
            Annuler
          </button>
          <button type="button" className={BUTTON_DANGER} onClick={discardBeforePendingAction}>
            Abandonner les modifications
          </button>
          <button ref={saveRef} type="button" className={BUTTON_PRIMARY} aria-disabled={saving} onClick={saveBeforePendingAction}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </>
      }
    >
      <p className="text-tily-sm text-tily-ink">Le fichier contient des modifications non enregistrées.</p>
      <p className="truncate text-tily-xs text-tily-muted">{path}</p>
    </AlertDialog>
  )
}
