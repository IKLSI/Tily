import { memo, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { useWorkspacesAgents } from '../../agents/useAgentSummary'
import { AgentStateIcon } from '../../agents/components/AgentStateIcon'
import type { Workspace, WorkspaceGroup } from '../../../model/session'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { InlineNameEditor } from '../../../components/InlineNameEditor'
import { CommandNoticeIcon } from '../../terminal/components/CommandNoticeIcon'
import { useCommandStore } from '../../terminal/commandStore'
import { workspacesCommandNotice } from '../../terminal/commandNotices'
import { beginGroupDrag } from './workspaceDrag'
import { COLLAPSE_KEY, EXPAND_KEY, MOVE_KEYS, PANEL_DROP_LINE, PANEL_HOVER_BUTTON, panelFiltered, type GroupMenuRequest, type WorkspacePanelActions } from './workspacePanel'
import { isMenuKey } from '../../../components/menuKeys'

const NO_MEMBERS: Workspace[] = []

interface WorkspaceGroupHeaderProps {
  group: WorkspaceGroup
  members: Workspace[]
  collapsed: boolean
  renaming: boolean
  dropBefore: boolean
  draggingSelf: boolean
  firstMemberId: string
  afterWorkspaceId: string | undefined
  filterContext: boolean
  actions: WorkspacePanelActions
  onOpenMenu: (request: GroupMenuRequest) => void
}

export const WorkspaceGroupHeader = memo(function WorkspaceGroupHeader({ group, members, collapsed, renaming, dropBefore, draggingSelf, firstMemberId, afterWorkspaceId, filterContext, actions, onOpenMenu }: WorkspaceGroupHeaderProps) {
  const { id, name, color } = group
  const summary = useWorkspacesAgents(collapsed ? members : NO_MEMBERS)
  const commandNotice = useCommandStore((state) => (collapsed ? workspacesCommandNotice(members, state.notices) : undefined))
  const nameColor = filterContext ? 'text-tily-muted/60' : color ? '' : 'text-tily-muted'

  const handleToggle = () => actions.toggleGroup(id)
  const handleRename = () => actions.startRenameGroup(id)
  const handleNew = (event: MouseEvent) => {
    event.stopPropagation()
    actions.newWorkspaceInGroup(id)
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    onOpenMenu({ groupId: id, x: event.clientX, y: event.clientY, returnFocus: null })
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moveOffset = MOVE_KEYS[event.key]
    if (event.key === 'F2') {
      event.preventDefault()
      handleRename()
    } else if (isMenuKey(event)) {
      event.preventDefault()
      const { left, bottom } = event.currentTarget.getBoundingClientRect()
      onOpenMenu({ groupId: id, x: left, y: bottom, returnFocus: event.currentTarget })
    } else if (event.altKey && moveOffset !== undefined) {
      event.preventDefault()
      actions.moveGroup(id, moveOffset)
    } else if (!event.altKey && ((event.key === EXPAND_KEY && collapsed) || (event.key === COLLAPSE_KEY && !collapsed))) {
      event.preventDefault()
      actions.toggleGroup(id)
    }
  }
  const stopPropagation = (event: MouseEvent) => event.stopPropagation()
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!renaming && !panelFiltered()) {
      beginGroupDrag(event, id, actions.moveGroupBefore)
    }
  }

  return (
    <div
      className={`group/heading relative ${draggingSelf ? 'opacity-50' : ''}`}
      data-group-slot={id}
      data-group-first={firstMemberId}
      data-group-after={afterWorkspaceId}
      data-group-collapsed={collapsed ? '' : undefined}
    >
      {dropBefore && <span aria-hidden="true" className={PANEL_DROP_LINE} />}
      <div className="group flex h-[28px] cursor-pointer items-center gap-[6px] rounded-tily px-[6px] select-none hover:bg-tily-raised" onContextMenu={handleContextMenu} onPointerDown={handlePointerDown}>
        {renaming ? (
          <span className="flex min-w-0 flex-1" onClick={stopPropagation} onContextMenu={stopPropagation}>
            <InlineNameEditor value={name} label="Nom du groupe" className="h-[22px] min-w-0 flex-1 font-semibold" onCommit={actions.commitRenameGroup} onCancel={actions.cancelRenameGroup} />
          </span>
        ) : (
          <>
            <button
              type="button"
              data-panel-row=""
              aria-expanded={!collapsed}
              data-tip={`${name} · ${collapsed ? 'Déplier' : 'Replier'} le groupe`}
              className={`flex min-w-0 max-w-full shrink cursor-pointer items-center gap-[6px] text-left text-tily-xs font-semibold tracking-[0.08em] uppercase ${nameColor}`}
              style={color && !filterContext ? { color } : undefined}
              onClick={handleToggle}
              onDoubleClick={handleRename}
              onKeyDown={handleKeyDown}
            >
              <Icon name={IconName.Chevron} size={10} className={`shrink-0 transition-transform duration-[120ms] ease-out ${collapsed ? '' : 'rotate-90'}`} />
              <span className="min-w-0 truncate">{name}</span>
            </button>
            <span aria-hidden="true" className="h-px min-w-[8px] flex-1 bg-tily-line" style={color ? { backgroundColor: `color-mix(in srgb, ${color} 40%, transparent)` } : undefined} />
          </>
        )}
        {summary && <AgentStateIcon state={summary.state} tip={summary.tip} />}
        {commandNotice && <CommandNoticeIcon notice={commandNotice} />}
        {collapsed && <span className="shrink-0 text-tily-xs leading-none text-tily-muted tabular-nums">{members.length}</span>}
        {!renaming && (
          <button type="button" className={PANEL_HOVER_BUTTON} data-tip="Nouveau workspace dans le groupe" aria-label={`Nouveau workspace dans le groupe ${name}`} onPointerDown={stopPropagation} onClick={handleNew}>
            <Icon name={IconName.Plus} size={10} />
          </button>
        )}
      </div>
    </div>
  )
})
