import { memo, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { activeTab, notePreview, type Workspace } from '../../../model/session'
import type { TabDropTarget } from '../../../stores/uiStore'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { InlineNameEditor } from '../../../components/InlineNameEditor'
import { isDropTarget } from './tabDrag'
import { beginWorkspaceDrag } from './workspaceDrag'
import { TruncatedName } from '../../../components/TruncatedName'
import { useWorkspaceHighlight } from './useWorkspaceHighlight'
import { CommandNoticeIcon } from '../../terminal/components/CommandNoticeIcon'
import { useCommandStore } from '../../terminal/commandStore'
import { workspaceCommandNotice } from '../../terminal/commandNotices'
import { WorkspaceTabRow } from './WorkspaceTabRow'
import { WorkspaceNewTabButton } from './WorkspaceNewTabButton'
import { COLLAPSE_KEY, EXPAND_KEY, menuRequestFor, MOVE_KEYS, PANEL_CLOSE_BUTTON, PANEL_DROP_LINE, PANEL_NOTE_BUTTON, panelFiltered, type PanelMenuRequest, type WorkspacePanelActions } from './workspacePanel'
import { isMenuKey } from '../../../components/menuKeys'

interface WorkspaceItemProps {
  workspace: Workspace
  workspaceNames: string[]
  selected: boolean
  renaming: boolean
  renamingTabId: string | null
  springOpen: boolean
  draggingTabId: string | null
  dropTarget: TabDropTarget | null
  draggingSelf: boolean
  dropBefore: boolean
  groupEnd: boolean
  groupEndBefore: string | undefined
  actions: WorkspacePanelActions
  onOpenMenu: (request: PanelMenuRequest) => void
  shownTabIds: Set<string> | null
  filterContext: boolean
}

const toggleTip = (expanded: boolean, count: number): string => `${expanded ? 'Replier' : 'Afficher'} ${count === 1 ? 'l’onglet' : `les ${count} onglets`}`

const rowStateOf = (dropInto: boolean, here: boolean): string => {
  if (dropInto) {
    return 'bg-tily-green-soft shadow-[inset_0_0_0_1px_var(--color-tily-focus)]'
  }
  return here ? 'bg-tily-green-soft' : 'hover:bg-tily-raised'
}

const nameColorOf = (selected: boolean, here: boolean, filterContext: boolean): string => {
  if (filterContext) {
    return 'text-tily-muted/60'
  }
  if (here) {
    return 'text-tily-green-deep'
  }
  return selected ? 'text-tily-ink' : 'text-tily-muted'
}

export const WorkspaceItem = memo(function WorkspaceItem({ workspace, workspaceNames, selected, renaming, renamingTabId, springOpen, draggingTabId, dropTarget, draggingSelf, dropBefore, actions, onOpenMenu, shownTabIds, filterContext, groupEnd, groupEndBefore }: WorkspaceItemProps) {
  const { id, name, tabs } = workspace
  const highlight = useWorkspaceHighlight(workspace)
  const expanded = shownTabIds !== null || springOpen || (workspace.expanded ?? selected)
  const commandNotice = useCommandStore((state) => workspaceCommandNotice(workspace, state.notices))
  const here = selected && !expanded
  const tabsId = `workspace-tabs-${id}`
  const currentPaneId = selected ? activeTab(workspace).active : undefined
  const tabNames = tabs.map((tab) => tab.name)
  const preview = notePreview(workspace.note)

  const handleSelect = () => {
    actions.selectWorkspace(id)
    actions.toggleWorkspace(id)
  }
  const handleNameClick = (event: MouseEvent) => {
    event.stopPropagation()
    handleSelect()
  }
  const handleRename = () => actions.startRenameWorkspace(id)
  const handleToggle = (event: MouseEvent) => {
    event.stopPropagation()
    actions.toggleWorkspace(id)
  }
  const handleClose = (event: MouseEvent) => {
    event.stopPropagation()
    actions.closeWorkspace(id)
  }
  const handleOpenNotes = (event: MouseEvent) => {
    event.stopPropagation()
    actions.openNotes(id)
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    onOpenMenu({ workspaceId: id, x: event.clientX, y: event.clientY, returnFocus: null })
  }
  const handleNameKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moveOffset = MOVE_KEYS[event.key]
    if (event.key === 'F2') {
      event.preventDefault()
      handleRename()
    } else if (isMenuKey(event)) {
      event.preventDefault()
      onOpenMenu(menuRequestFor(event, id))
    } else if (event.altKey && moveOffset !== undefined) {
      event.preventDefault()
      actions.moveWorkspace(id, moveOffset)
    } else if (!event.altKey && ((event.key === EXPAND_KEY && !expanded) || (event.key === COLLAPSE_KEY && expanded))) {
      event.preventDefault()
      actions.toggleWorkspace(id)
    }
  }
  const stopPropagation = (event: MouseEvent) => event.stopPropagation()
  const handleHeaderPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!panelFiltered()) {
      beginWorkspaceDrag(event, id, actions.moveWorkspaceTo)
    }
  }

  return (
    <div className={`relative mb-[8px] ${draggingSelf ? 'opacity-50' : ''}`} data-workspace-slot={id} data-workspace-group={workspace.group} data-group-end={groupEnd ? '' : undefined} data-group-end-before={groupEndBefore}>
      {dropBefore && <span aria-hidden="true" className={PANEL_DROP_LINE} />}
      <div
        className={`group flex h-[28px] cursor-pointer items-center gap-[4px] rounded-tily px-[2px] transition-colors duration-150 select-none ${rowStateOf(!expanded && isDropTarget(dropTarget, id), here)}`}
        data-drop-workspace={id}
        data-spring-workspace={expanded ? undefined : id}
        onClick={handleSelect}
        onContextMenu={handleContextMenu}
        onPointerDown={handleHeaderPointerDown}
      >
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={tabsId}
          aria-label={`${expanded ? 'Replier' : 'Afficher'} ${tabs.length === 1 ? 'l’onglet' : `les ${tabs.length} onglets`} de ${name}`}
          data-tip={toggleTip(expanded, tabs.length)}
          className="flex size-[20px] shrink-0 cursor-pointer items-center justify-center rounded-tily-sm text-tily-muted hover:text-tily-ink"
          onClick={handleToggle}
        >
          <Icon name={IconName.Chevron} size={10} className={`translate-y-[0.5px] transition-transform duration-[120ms] ease-out ${expanded ? 'rotate-90' : ''}`} />
        </button>
        {renaming ? (
          <span className="flex min-w-0 flex-1" onClick={stopPropagation} onContextMenu={stopPropagation}>
            <InlineNameEditor value={name} label="Nom du workspace" className="h-[22px] min-w-0 flex-1 font-semibold" onCommit={actions.commitRenameWorkspace} onCancel={actions.cancelRenameWorkspace} />
          </span>
        ) : (
          <button
            type="button"
            data-panel-row=""
            aria-expanded={expanded}
            data-tip={name}
            className={`flex h-full min-w-0 flex-1 cursor-pointer items-center text-left text-tily-base font-semibold ${nameColorOf(selected, here, filterContext)}`}
            onClick={handleNameClick}
            onDoubleClick={handleRename}
            onKeyDown={handleNameKeyDown}
          >
            <TruncatedName name={name} siblings={workspaceNames} className="flex-1" highlight={highlight} />
          </button>
        )}
        {preview && (
          <button type="button" className={PANEL_NOTE_BUTTON} data-tip={`${preview} · Afficher les notes`} aria-label={`Afficher les notes de ${name}`} onClick={handleOpenNotes}>
            <Icon name={IconName.Note} size={11} />
          </button>
        )}
        {!expanded && commandNotice && <CommandNoticeIcon notice={commandNotice} />}
        <WorkspaceNewTabButton workspaceId={id} name={name} actions={actions} />
        <span className="relative flex shrink-0">
          <button type="button" className={`peer ${PANEL_CLOSE_BUTTON}`} data-tip="Fermer le workspace" aria-label={`Fermer le workspace ${name}`} onClick={handleClose}>
            <Icon name={IconName.Close} size={10} />
          </button>
          {!expanded && (
            <span className="pointer-events-none absolute inset-0 flex translate-y-px items-center justify-center text-tily-xs leading-none text-tily-muted tabular-nums group-hover:hidden peer-focus-visible:hidden" aria-hidden="true">
              {tabs.length}
            </span>
          )}
        </span>
      </div>
      {expanded && (
        <ul id={tabsId} className="relative mb-[4px] pl-[20px] before:absolute before:top-0 before:bottom-[15px] before:left-[12px] before:w-px before:bg-tily-line">
          {tabs.filter((tab) => !shownTabIds || shownTabIds.has(tab.id)).map((tab) => (
            <WorkspaceTabRow
              key={tab.id}
              workspaceId={id}
              tab={tab}
              siblings={tabNames}
              active={selected && tab.id === workspace.active}
              renaming={tab.id === renamingTabId}
              dragging={tab.id === draggingTabId}
              dropBefore={isDropTarget(dropTarget, id, tab.id)}
              currentPaneId={currentPaneId}
              actions={actions}
              onOpenMenu={onOpenMenu}
            />
          ))}
          <li aria-hidden="true" className="relative">
            {isDropTarget(dropTarget, id) && <span className={PANEL_DROP_LINE} />}
          </li>
        </ul>
      )}
    </div>
  )
})
