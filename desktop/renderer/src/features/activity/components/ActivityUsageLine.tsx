import type { Usage } from '../activityView'
import { ActivityFigures } from './ActivityFigures'

interface ActivityUsageLineProps {
  label: string
  usage: Usage
  detail?: boolean
}

export function ActivityUsageLine({ label, usage, detail = false }: ActivityUsageLineProps) {
  return (
    <div className={`flex items-baseline gap-[6px] ${detail ? 'pl-[10px] text-tily-muted' : 'font-medium text-tily-ink'}`}>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <ActivityFigures usage={usage} />
    </div>
  )
}
