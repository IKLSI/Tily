import { formatCpu, formatRam, type Usage } from '../activityView'

interface ActivityFiguresProps {
  usage: Pick<Usage, 'cpu' | 'ram'>
}

const BUSY_CPU = 100

export function ActivityFigures({ usage }: ActivityFiguresProps) {
  return (
    <span className="flex shrink-0 items-baseline gap-[6px] tabular-nums">
      <span className={`w-[44px] text-right ${usage.cpu > BUSY_CPU ? 'font-semibold text-tily-warning' : 'text-tily-muted'}`}>{formatCpu(usage.cpu)}</span>
      <span className="w-[54px] text-right text-tily-ink-soft">{formatRam(usage.ram)}</span>
    </span>
  )
}
