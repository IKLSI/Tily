import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { GitContext } from '../../../bridge/messages'
import type { Session } from '../../../model/session'
import { ActivityPanel } from '../../activity/components/ActivityPanel'
import { useHostStore } from '../../../stores/hostStore'
import { openCloneDialog } from '../../clone/cloneActions'
import { WorktreePickerKind } from '../../worktrees/worktreeStore'
import { openWorktreePicker } from '../../worktrees/worktreeActions'
import { worktreesOfTabs } from '../../worktrees/worktreePaths'
import { useUiStore } from '../../../stores/uiStore'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { FloatingMenu } from '../../../components/FloatingMenu'
import type { ActionMenuItem } from '../../../components/ActionMenu'
import { CommandShortcut } from '../../../components/MenuShortcut'
import { WorkspaceContextMenu } from './WorkspaceContextMenu'
import { filterWorkspaceTree, isFilterActive } from '../workspaceFilter'
import { openWorkspaceFilter } from '../workspaceFilterActions'
import { WorkspaceFilterField } from './WorkspaceFilterField'
import { WorkspaceGroupContextMenu } from './WorkspaceGroupContextMenu'
import { WorkspaceGroupHeader } from './WorkspaceGroupHeader'
import { HEADER_BUTTON, WorkspaceHeaderActions } from './WorkspaceHeaderActions'
import { WorkspaceItem } from './WorkspaceItem'
import { workspaceBlocks } from '../../../model/workspaceGroups'
import { isWorkspaceDropTarget } from './workspaceDrag'
import { handlePanelRowKeys, menuPlaceOf, PANEL_DROP_LINE, type GroupMenuRequest, type PanelMenuRequest, type WorkspacePanelActions } from './workspacePanel'
import { Command } from '../../keyboard/commands'
import { useShortcutTip } from '../../keyboard/shortcutLabels'

interface WorkspaceTreeProps {
  session: Session
  renamingWorkspaceId: string | null
  renamingTabId: string | null
  actions: WorkspacePanelActions
}

const NAME_SEPARATOR = '\n'

const handleCloneRepository = (): void => openCloneDialog()
const handleCreateWorktree = (): void => openWorktreePicker(WorktreePickerKind.Source)
const NO_CONTEXTS: Record<string, GitContext> = {}

export function WorkspaceTree({ session, renamingWorkspaceId, renamingTabId, actions }: WorkspaceTreeProps) {
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const [moreAnchor, setMoreAnchor] = useState<{ x: number; y: number } | null>(null)
  const hideSidebarTip = useShortcutTip('Masquer les workspaces', Command.ToggleSidebar)
  const { draggingTabId, tabDropTarget, springWorkspaceIds, draggingWorkspaceId, draggingGroupId, renamingGroupId, workspaceDropTarget } = useUiStore(
    useShallow((state) => ({
      draggingTabId: state.draggingTabId,
      tabDropTarget: state.tabDropTarget,
      springWorkspaceIds: state.springWorkspaceIds,
      draggingWorkspaceId: state.draggingWorkspaceId,
      draggingGroupId: state.draggingGroupId,
      renamingGroupId: state.renamingGroupId,
      workspaceDropTarget: state.workspaceDropTarget,
    })),
  )
  const filterText = useUiStore((state) => state.workspaceFilter)
  const contexts = useHostStore((state) => (isFilterActive(filterText) ? state.contexts : NO_CONTEXTS))
  const filter = useMemo(() => (isFilterActive(filterText) ? filterWorkspaceTree(session, filterText, contexts) : null), [session, filterText, contexts])
  const dragging = draggingWorkspaceId !== null || draggingGroupId !== null
  const blocks = useMemo(() => workspaceBlocks(session), [session])
  const [groupMenu, setGroupMenu] = useState<GroupMenuRequest | null>(null)
  const [menu, setMenu] = useState<PanelMenuRequest | null>(null)
  const namesKey = session.workspaces.map((workspace) => workspace.name).join(NAME_SEPARATOR)
  const workspaceNames = useMemo(() => namesKey.split(NAME_SEPARATOR), [namesKey])

  const handleOpenMore = () => {
    const rect = moreButtonRef.current?.getBoundingClientRect()
    if (rect) {
      setMoreAnchor({ x: rect.left, y: rect.bottom })
    }
  }
  const handleCloseMore = () => setMoreAnchor(null)
  const closingMore = (run: () => void) => () => {
    handleCloseMore()
    run()
  }
  const moreItems: ActionMenuItem[] = [
    { id: 'projects', label: 'Ouvrir un projet', detail: <CommandShortcut command={Command.Projects} />, run: closingMore(actions.openProjects) },
    { id: 'clone', label: 'Cloner un dépôt', run: closingMore(handleCloneRepository) },
    { id: 'worktree', label: 'Créer un worktree', detail: <CommandShortcut command={Command.CreateWorktree} />, run: closingMore(handleCreateWorktree) },
  ]

  const handleOpenMenu = useCallback((request: PanelMenuRequest) => setMenu(request), [])
  const handleOpenGroupMenu = useCallback((request: GroupMenuRequest) => setGroupMenu(request), [])
  const handleRunGroupMenu = useCallback(() => setGroupMenu(null), [])
  const handleDismissGroupMenu = useCallback(() => {
    const returnFocus = groupMenu?.returnFocus
    setGroupMenu(null)
    if (returnFocus?.isConnected) {
      returnFocus.focus()
    }
  }, [groupMenu])
  const handleRunMenu = useCallback(() => setMenu(null), [])
  const handleDismissMenu = useCallback(() => {
    const returnFocus = menu?.returnFocus
    setMenu(null)
    if (returnFocus?.isConnected) {
      returnFocus.focus()
    }
  }, [menu])

  return (
    <aside data-sidebar="" className="@container flex h-full min-h-0 flex-col bg-tily-paper" style={{ width: session.sidebar }}>
      <div className="flex h-[44px] shrink-0 items-center gap-[2px] border-b border-tily-line-soft px-[8px] text-tily-muted">
        <button type="button" className={HEADER_BUTTON} aria-label="Masquer les workspaces" data-tip={hideSidebarTip} onClick={actions.toggleSidebar}>
          <Icon name={IconName.Sidebar} />
        </button>
        <span className="flex-1 pl-[6px] text-tily-xs font-semibold tracking-[0.08em] uppercase">Workspaces</span>
        <button type="button" className={HEADER_BUTTON} aria-label="Filtrer workspaces et onglets" data-tip="Filtrer workspaces et onglets" onClick={openWorkspaceFilter}>
          <Icon name={IconName.Search} />
        </button>
        <WorkspaceHeaderActions session={session} moreButtonRef={moreButtonRef} onNewWorkspace={actions.newWorkspace} onOpenMore={handleOpenMore} />
      </div>
      {moreAnchor && <FloatingMenu x={moreAnchor.x} y={moreAnchor.y} label="Plus d’actions" items={moreItems} onClose={handleCloseMore} />}
      {filterText !== null && <WorkspaceFilterField text={filterText} activeWorkspaceId={session.active} />}
      <nav className="min-h-0 flex-1 overflow-auto p-[8px]" data-workspace-list="" onKeyDown={handlePanelRowKeys}>
        {filter && filter.shownWorkspaces.size === 0 && <p className="px-[6px] py-[4px] text-tily-sm text-tily-muted">Aucun résultat.</p>}
        {blocks.map((block) => {
          const group = block.group
          const shown = block.workspaces.filter((workspace) => !filter || filter.shownWorkspaces.has(workspace.id))
          if (shown.length === 0) {
            return null
          }
          const collapsed = group !== undefined && group.collapsed === true && !filter
          const lastMember = block.workspaces[block.workspaces.length - 1]
          const afterId = block.afterWorkspaceId
          const items = collapsed
            ? []
            : shown.map((workspace) => (
                <WorkspaceItem
                  key={workspace.id}
                  workspace={workspace}
                  workspaceNames={workspaceNames}
                  selected={workspace.id === session.active}
                  renaming={workspace.id === renamingWorkspaceId}
                  renamingTabId={workspace.tabs.some((tab) => tab.id === renamingTabId) ? renamingTabId : null}
                  springOpen={springWorkspaceIds.includes(workspace.id)}
                  draggingTabId={workspace.tabs.some((tab) => tab.id === draggingTabId) ? draggingTabId : null}
                  dropTarget={tabDropTarget?.workspaceId === workspace.id ? tabDropTarget : null}
                  draggingSelf={workspace.id === draggingWorkspaceId || (group !== undefined && group.id === draggingGroupId)}
                  dropBefore={dragging && isWorkspaceDropTarget(workspaceDropTarget, workspace.id, workspace.group)}
                  groupEnd={group !== undefined && workspace === lastMember}
                  groupEndBefore={group && workspace === lastMember ? afterId : undefined}
                  actions={actions}
                  onOpenMenu={handleOpenMenu}
                  shownTabIds={filter?.shownTabs ?? null}
                  filterContext={filter?.context.has(workspace.id) ?? false}
                />
              ))
          if (!group) {
            return items
          }
          return (
            <div key={group.id} data-group-card="" className="relative mt-[12px] mb-[2px] rounded-[10px] bg-[color-mix(in_srgb,var(--group-rail,var(--color-tily-muted))_8%,transparent)] p-[3px] first:mt-[2px] [[data-group-card]+&]:mt-[12px]" style={group.color ? ({ '--group-rail': group.color } as CSSProperties) : undefined}>
              <WorkspaceGroupHeader
                group={group}
                members={block.workspaces}
                collapsed={collapsed}
                renaming={group.id === renamingGroupId}
                dropBefore={dragging && isWorkspaceDropTarget(workspaceDropTarget, block.firstMemberId, undefined)}
                draggingSelf={group.id === draggingGroupId}
                firstMemberId={block.firstMemberId}
                afterWorkspaceId={afterId}
                filterContext={filter?.context.has(group.id) ?? false}
                actions={actions}
                onOpenMenu={handleOpenGroupMenu}
              />
              <div className="mt-[4px] pl-[12px]">{items}</div>
              {dragging && isWorkspaceDropTarget(workspaceDropTarget, afterId, group.id) && (
                <div aria-hidden="true" className="relative mb-[8px] h-[4px]">
                  <span className={PANEL_DROP_LINE} />
                </div>
              )}
            </div>
          )
        })}
        {dragging && isWorkspaceDropTarget(workspaceDropTarget) && (
          <div aria-hidden="true" className="relative h-[4px]">
            <span className={PANEL_DROP_LINE} />
          </div>
        )}
      </nav>
      <ActivityPanel session={session} />
      {groupMenu && <WorkspaceGroupContextMenu request={groupMenu} actions={actions} onRun={handleRunGroupMenu} onDismiss={handleDismissGroupMenu} />}
      {menu && (
        <WorkspaceContextMenu
          request={menu}
          place={menuPlaceOf(session, menu)}
          actions={actions}
          worktrees={worktreesOfTabs(session, menu.workspaceId, menu.tabId, useHostStore.getState().contexts)}
          onRun={handleRunMenu}
          onDismiss={handleDismissMenu}
        />
      )}
    </aside>
  )
}
