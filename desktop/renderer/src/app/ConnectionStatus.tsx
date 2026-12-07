import { Spinner } from '../components/Spinner'
import { useHostStore } from '../stores/hostStore'

export function ConnectionStatus() {
  const text = useHostStore((state) => state.status.text)

  return (
    <div role="status" className="flex h-full items-center justify-center gap-2 text-tily-muted">
      <Spinner size={14} />
      <span>{text}</span>
    </div>
  )
}
