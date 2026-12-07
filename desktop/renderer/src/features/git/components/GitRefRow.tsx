import { memo, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import type { GitRefKind } from '../../../bridge/gitMessages'
import { refIndent } from '../gitBranchTree'
import { beginRefDrag, sameRef } from '../gitDrag'
import { selectModeOf, type GitRefHandlers } from '../gitRows'
import { useGitStore } from '../gitStore'
import { GitAheadBehind } from './GitAheadBehind'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { ROW_ACTION } from '../../right-panel/components/rightPanelStyles'
import { Spinner } from '../../../components/Spinner'
import { isMenuKey } from '../../../components/menuKeys'

interface GitRefRowProps {
  rowKey: string
  name: string
  meta?: string
  ahead?: number
  behind?: number
  metaIcon?: IconName
  metaTip?: string
  tip?: string
  current?: boolean
  selected: boolean
  depth?: number
  focusable: boolean
  dropKind?: GitRefKind
  refName?: string
  handlers: GitRefHandlers
}

export const GitRefRow = memo(function GitRefRow({ rowKey, name, meta, ahead = 0, behind = 0, metaIcon, metaTip, tip, current = false, selected, depth = 0, focusable, dropKind, refName, handlers }: GitRefRowProps) {
  const handle = dropKind && refName !== undefined ? { kind: dropKind, name: refName } : undefined
  const dropTarget = useGitStore((store) => handle !== undefined && sameRef(store.drag?.target, handle))
  const pending = useGitStore((store) => refName !== undefined && store.busy !== null && store.busyRefs.includes(refName))
  const shownMeta = meta ?? (ahead > 0 || behind > 0 ? <GitAheadBehind ahead={ahead} behind={behind} /> : undefined)
  const handleActivate = () => handlers.activate(rowKey)
  const handleClick = (event: MouseEvent) => {
    handlers.focus(rowKey)
    handlers.select(rowKey, selectModeOf(event))
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    handlers.focus(rowKey)
    handlers.menu(rowKey, event.clientX, event.clientY)
  }
  const handleMoreClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    handlers.menu(rowKey, rect.left, rect.bottom)
  }
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (handle) {
      const row = event.currentTarget
      beginRefDrag(event, handle, () => row.focus())
    }
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      handleActivate()
    } else if (isMenuKey(event)) {
      event.preventDefault()
      event.stopPropagation()
      const rect = event.currentTarget.getBoundingClientRect()
      handlers.menu(rowKey, rect.left + 24, rect.bottom)
    }
  }

  return (
    <div
      role="option"
      aria-selected={selected}
      data-git-row={rowKey}
      data-git-drop-kind={handle?.kind}
      data-git-drop-name={handle?.name}
      tabIndex={focusable ? 0 : -1}
      data-tip={tip}
      style={{ paddingLeft: refIndent(depth) }}
      className={`group flex h-[24px] cursor-pointer items-center gap-[6px] pr-[4px] text-tily-sm select-none ${selected ? 'bg-tily-green-soft' : 'hover:bg-tily-green-hover'} ${current || selected ? 'text-tily-green-deep' : 'text-tily-ink-soft hover:text-tily-ink'} ${dropTarget ? 'outline-2 -outline-offset-2 outline-tily-focus' : ''} ${pending ? 'opacity-60' : ''}`}
      onClick={handleClick}
      onDoubleClick={handleActivate}
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
    >
      <span className="flex w-[12px] shrink-0 translate-y-px justify-center text-tily-green">
        {pending ? <Spinner /> : current && <Icon name={IconName.Check} />}
      </span>
      <span className="flex min-w-0 flex-1 items-baseline gap-[6px]">
        <span className={`min-w-0 flex-1 truncate ${current ? 'font-semibold' : ''}`}>{name}</span>
        {metaIcon && (
          <span className="flex shrink-0 translate-y-px self-center text-tily-muted" data-tip={metaTip}>
            <Icon name={metaIcon} />
          </span>
        )}
        {shownMeta && (
          <span className="max-w-[45%] min-w-0 truncate text-tily-xs text-tily-muted" data-tip={metaTip}>
            {shownMeta}
          </span>
        )}
      </span>
      <button type="button" tabIndex={-1} className={`${ROW_ACTION} opacity-0 group-focus-within:opacity-100 group-hover:opacity-100`} aria-label={`Actions de ${name}`} data-tip="Actions (Maj+F10)" onClick={handleMoreClick}>
        <Icon name={IconName.More} />
      </button>
    </div>
  )
})
