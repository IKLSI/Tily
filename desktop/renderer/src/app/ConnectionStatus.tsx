import { Spinner } from '../components/Spinner'

export function ConnectionStatus() {
  return (
    <div role="status" className="flex h-full items-center justify-center gap-2 text-tily-muted">
      <Spinner size={14} />
      <span>Connexion à l’hôte…</span>
    </div>
  )
}
