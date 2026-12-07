import type { MouseEvent, ReactNode } from 'react'
import { SplitAxis } from '../../../model/session'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { PANE_HEADER_BUTTON, REVEALED_ON_HOVER } from '../../../components/paneHeaderStyles'
import { usePaneHeaderTips } from '../paneHeaderTips'

const SINGLE_CLICK = 1

const ignoringRepeatedClicks = (action: () => void) => (event: MouseEvent) => {
  if (event.detail <= SINGLE_CLICK) {
    action()
  }
}

interface PaneHeaderControlsProps {
  paneId: string
  active: boolean
  zoomed: boolean
  splitClassName?: string
  onSplit: (paneId: string, axis: SplitAxis) => void
  onToggleZoom: (paneId: string) => void
  onClose: (paneId: string) => void
  children?: ReactNode
}

export function PaneHeaderControls({ paneId, active, zoomed, splitClassName = '', onSplit, onToggleZoom, onClose, children }: PaneHeaderControlsProps) {
  const tips = usePaneHeaderTips()
  const revealed = active ? '' : REVEALED_ON_HOVER
  const handleSplitSideBySide = () => onSplit(paneId, SplitAxis.Horizontal)
  const handleSplitTopBottom = () => onSplit(paneId, SplitAxis.Vertical)
  const handleToggleZoom = () => onToggleZoom(paneId)
  const handleClose = () => onClose(paneId)

  return (
    <>
      <button type="button" className={`${PANE_HEADER_BUTTON} ${splitClassName} ${revealed}`} data-tip={tips.splitSideBySide} aria-label="Split côte à côte" onClick={ignoringRepeatedClicks(handleSplitSideBySide)}>
        <Icon name={IconName.SplitColumns} />
      </button>
      <button type="button" className={`${PANE_HEADER_BUTTON} ${revealed}`} data-tip={tips.splitTopBottom} aria-label="Split haut / bas" onClick={ignoringRepeatedClicks(handleSplitTopBottom)}>
        <Icon name={IconName.SplitRows} />
      </button>
      {children}
      {zoomed && (
        <button type="button" className={`${PANE_HEADER_BUTTON} text-tily-green`} data-tip={tips.reduce} aria-label="Réduire le pane" onClick={handleToggleZoom}>
          <Icon name={IconName.Unzoom} />
        </button>
      )}
      <button type="button" className={`${PANE_HEADER_BUTTON} hover:text-tily-error ${revealed}`} data-tip={tips.close} aria-label="Fermer le pane" onClick={ignoringRepeatedClicks(handleClose)}>
        <Icon name={IconName.Close} />
      </button>
    </>
  )
}
