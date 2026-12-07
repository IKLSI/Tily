import type { ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { SECTION_TITLE } from '../../right-panel/components/rightPanelStyles'

interface GitGroupHeaderProps {
  title: string
  count?: number
  tip?: string
  collapsed?: boolean
  onToggle?: () => void
  children?: ReactNode
}

export function GitGroupHeader({ title, count, tip, collapsed = false, onToggle, children }: GitGroupHeaderProps) {
  return (
    <div className={`flex h-[26px] shrink-0 items-center gap-[6px] pr-[4px] ${onToggle ? 'pl-[4px]' : 'pl-[12px]'}`}>
      {onToggle && (
        <button
          type="button"
          aria-label={collapsed ? `Déplier ${title}` : `Replier ${title}`}
          aria-expanded={!collapsed}
          data-tip={collapsed ? 'Déplier' : 'Replier'}
          className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-tily text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink"
          onClick={onToggle}
        >
          <Icon name={IconName.Chevron} size={10} className={`transition-transform duration-[120ms] ease-out ${collapsed ? '' : 'rotate-90'}`} />
        </button>
      )}
      <span className={SECTION_TITLE} data-tip={tip}>
        {title}
      </span>
      {count !== undefined && <span className="text-tily-xs text-tily-ink-soft">{count}</span>}
      <span className="flex-1" />
      {children}
    </div>
  )
}
