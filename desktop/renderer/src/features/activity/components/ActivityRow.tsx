import type { ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import type { Usage } from '../activityView'
import { ActivityFigures } from './ActivityFigures'

interface ActivityRowProps {
  id: string
  label: ReactNode
  usage: Usage
  share: number
  open: boolean
  onToggle: (id: string) => void
  children: ReactNode
}

export function ActivityRow({ id, label, usage, share, open, onToggle, children }: ActivityRowProps) {
  const handleToggle = () => onToggle(id)

  return (
    <div className={`rounded-tily border transition-colors duration-[120ms] ${open ? 'border-tily-line bg-tily-panel' : 'border-transparent hover:bg-tily-green-hover'}`}>
      <button type="button" aria-expanded={open} className="flex w-full cursor-pointer flex-col gap-[5px] rounded-tily px-[8px] pt-[6px] pb-[7px] text-left text-tily-xs text-tily-ink" onClick={handleToggle}>
        <span className="flex w-full items-center gap-[6px]">
          <Icon name={IconName.Chevron} size={10} className={`shrink-0 text-tily-muted transition-transform duration-[120ms] ease-out ${open ? 'rotate-90' : ''}`} />
          <span className="flex min-w-0 flex-1 items-center gap-[6px]">{label}</span>
          <ActivityFigures usage={usage} />
        </span>
        <span className="block h-[3px] w-full overflow-hidden rounded-full bg-tily-line-soft" aria-hidden="true">
          <span className="block h-full rounded-full bg-tily-green/70 transition-[width] duration-300 ease-out" style={{ width: `${share}%` }} />
        </span>
      </button>
      {open && <div className="flex flex-col gap-[6px] border-t border-tily-line-soft px-[8px] py-[6px] text-tily-xs">{children}</div>}
    </div>
  )
}
