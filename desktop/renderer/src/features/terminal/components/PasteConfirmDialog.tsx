import { useRef } from 'react'
import { AlertDialog } from '../../../components/AlertDialog'
import { usePasteStore, type PasteRequest } from '../pasteStore'
import { cancelPaste, confirmPaste } from '../terminalActions'
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../components/controlStyles'

const PREVIEW_LINES = 8

const hiddenLinesLabel = (hidden: number): string => (hidden === 1 ? '… et 1 autre ligne' : `… et ${hidden} autres lignes`)

function PasteConfirmContent({ request }: { request: PasteRequest }) {
  const confirmRef = useRef<HTMLButtonElement>(null)
  const title = `Coller ${request.lines.length} lignes ?`
  const hidden = request.lines.length - PREVIEW_LINES

  return (
    <AlertDialog
      title={title}
      width="w-[560px]"
      initialFocus={confirmRef}
      onCancel={cancelPaste}
      footer={
        <>
          <button type="button" className={BUTTON_SECONDARY} data-tip="Échap" onClick={cancelPaste}>
            Annuler
          </button>
          <button ref={confirmRef} type="button" className={BUTTON_PRIMARY} data-tip="Entrée" onClick={confirmPaste}>
            Coller et exécuter
          </button>
        </>
      }
    >
      <p className="text-tily-sm text-tily-warning">Ce shell n’attend pas Entrée : chaque ligne collée s’exécute dès qu’elle arrive.</p>
      <pre className="overflow-x-auto rounded-tily-sm border border-tily-line bg-tily-terminal px-3 py-2 font-mono text-tily-sm text-tily-terminal-ink">
        {request.lines.slice(0, PREVIEW_LINES).join('\n')}
      </pre>
      {hidden > 0 && <p className="text-tily-xs text-tily-muted">{hiddenLinesLabel(hidden)}</p>}
    </AlertDialog>
  )
}

export function PasteConfirmDialog() {
  const request = usePasteStore((state) => state.request)
  return request ? <PasteConfirmContent request={request} /> : null
}
