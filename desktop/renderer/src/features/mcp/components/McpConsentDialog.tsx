import { useArmedAfterDelay } from '../../../components/useArmedAfterDelay'
import { AlertDialog } from '../../../components/AlertDialog'
import { useEffect, useRef } from 'react'
import { answerConsent, ConsentAnswer } from '../mcpConsent'
import { useMcpConsentStore, type McpConsentRequest } from '../mcpConsentStore'
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../components/controlStyles'

const LABEL = 'text-tily-xs text-tily-muted'
const VALUE = 'text-tily-sm text-tily-ink'
const TITLE = 'Claude Code demande votre accord'

const waitingLabel = (waiting: number): string => (waiting === 1 ? 'Une autre demande attend après celle-ci.' : `${waiting} autres demandes attendent après celle-ci.`)

function McpConsentContent({ request, waiting }: { request: McpConsentRequest; waiting: number }) {
  const refuseRef = useRef<HTMLButtonElement>(null)
  const armed = useArmedAfterDelay(true)

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    refuseRef.current?.focus()
    return () => {
      if (previous?.isConnected && !useMcpConsentStore.getState().queue.length) {
        previous.focus()
      }
    }
  }, [request.id])

  const handleRefuse = () => answerConsent(request.id, ConsentAnswer.Refused)
  const handleAllow = () => {
    if (armed) {
      answerConsent(request.id, ConsentAnswer.Allowed)
    }
  }

  return (
    <AlertDialog
      title={TITLE}
      width="w-[560px]"
      onCancel={handleRefuse}
      dismissOnBackdrop={false}
      footer={
        <>
          <button ref={refuseRef} type="button" className={BUTTON_SECONDARY} data-tip="Entrée ou Échap" onClick={handleRefuse}>
            Refuser
          </button>
          <button type="button" className={BUTTON_PRIMARY} aria-disabled={!armed} onClick={handleAllow}>
            Autoriser
          </button>
        </>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2">
        <dt className={LABEL}>Agent</dt>
        <dd className={VALUE}>{request.agent}</dd>
        <dt className={LABEL}>Action</dt>
        <dd className={`${VALUE} font-semibold`}>{request.action}</dd>
        <dt className={LABEL}>Cible</dt>
        <dd className={VALUE}>{request.target}</dd>
      </dl>
      {request.detail && <pre className="overflow-x-auto rounded-tily-sm border border-tily-line bg-tily-terminal px-3 py-2 font-mono text-tily-sm whitespace-pre-wrap text-tily-terminal-ink">{request.detail}</pre>}
      <p className="text-tily-xs text-tily-muted">Sans réponse dans les 2 minutes, la demande est refusée.{waiting > 0 ? ` ${waitingLabel(waiting)}` : ''}</p>
    </AlertDialog>
  )
}

export function McpConsentDialog() {
  const queue = useMcpConsentStore((state) => state.queue)
  const request = queue[0]
  return request ? <McpConsentContent key={request.id} request={request} waiting={queue.length - 1} /> : null
}
