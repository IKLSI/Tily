import { useMemo, useState } from 'react'
import type { GitRefLabel } from '../../../bridge/gitMessages'
import { estimatedPillWidth, visibleRefCount } from '../gitRefFit'
import { refLabelText } from '../gitLabels'
import { laneBar, type GitGraphRowHandlers } from './gitGraphStyles'
import { GitRefPill } from './GitRefPill'

interface GitRefLabelsProps {
  refs: GitRefLabel[]
  color: number
  width: number
  remotes: string[]
  handlers: GitGraphRowHandlers
}

export function GitRefLabels({ refs, color, width, remotes, handlers }: GitRefLabelsProps) {
  const [expanded, setExpanded] = useState(false)
  const shown = useMemo(() => visibleRefCount(refs.map((label) => estimatedPillWidth(label, refLabelText(label, remotes))), width), [refs, remotes, width])
  const visible = refs.slice(0, shown)
  const hidden = refs.slice(shown)
  const expandable = hidden.length > 0

  const handlePointerEnter = (): void => setExpanded(expandable)
  const handlePointerLeave = (): void => setExpanded(false)

  return (
    <div className="relative h-full shrink-0" style={{ width }} onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
      <div className="flex h-full items-center gap-[4px] overflow-hidden pl-[6px]">
        {visible.map((label) => (
          <GitRefPill key={`${label.kind}:${label.name}`} label={label} text={refLabelText(label, remotes)} color={color} onMenu={handlers.openLabelMenu} onActivate={handlers.activateLabel} />
        ))}
        {expandable && (
          <span className={`shrink-0 rounded-tily-sm px-[4px] text-tily-xs ${expanded ? 'bg-tily-green-soft text-tily-ink' : 'bg-tily-paper text-tily-muted'}`}>{`+${hidden.length}`}</span>
        )}
        {visible.length > 0 && <span className={`h-[1.5px] min-w-[6px] flex-1 ${laneBar(color)}`} />}
      </div>
      {expanded && (
        <div className="absolute top-full left-px z-20 -mt-[4px] flex w-max max-w-[360px] flex-col items-start gap-[2px] rounded-tily-sm border border-tily-line bg-tily-panel p-[4px] shadow-tily-popover">
          {hidden.map((label) => (
            <div key={`${label.kind}:${label.name}`} className="flex h-[22px] max-w-full items-center">
              <GitRefPill label={label} text={refLabelText(label, remotes)} color={color} onMenu={handlers.openLabelMenu} onActivate={handlers.activateLabel} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
