import { GitRefKind } from '../../../bridge/gitMessages'
import { useGitStore } from '../gitStore'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'

const POINTER_OFFSET_X = 14
const POINTER_OFFSET_Y = 10

export function GitDragGhost() {
  const drag = useGitStore((store) => store.drag)
  if (!drag) {
    return null
  }
  const hint = drag.target ? `→ ${drag.target.name}` : 'Déposez sur une autre branche'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-50 flex max-w-[360px] items-center gap-[6px] rounded-tily border border-tily-line bg-tily-paper px-[8px] py-[3px] text-tily-xs text-tily-ink shadow-tily-popover"
      style={{ left: drag.x + POINTER_OFFSET_X, top: drag.y + POINTER_OFFSET_Y }}
    >
      <Icon name={drag.source.kind === GitRefKind.Remote ? IconName.Remote : IconName.Local} className="shrink-0" />
      <span className="truncate font-semibold">{drag.source.name}</span>
      <span className={`shrink-0 ${drag.target ? 'text-tily-green-deep' : 'text-tily-muted'}`}>{hint}</span>
    </div>
  )
}
