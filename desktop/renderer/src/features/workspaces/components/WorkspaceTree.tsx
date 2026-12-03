import { useCallback, useMemo, useState, type MouseEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { GitContext } from '../../../bridge/messages'
import type { Session } from '../../../model/session'
import { ActivityPanel } from '../../activity/components/ActivityPanel'
import { useAgentStore } from '../../agents/agentStore'
import { useHostStore } from '../../../stores/hostStore'
import { openCloneDialog } from '../../clone/cloneActions'
import { WorktreePickerKind } from '../../worktrees/worktreeStore'
import { openWorktreePicker } from '../../worktrees/worktreeActions'
import { worktreesOfTabs } from '../../worktrees/worktreePaths'
import { useUiStore } from '../../../stores/uiStore'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { WorkspaceContextMenu } from './WorkspaceContextMenu'
import { filterWorkspaceTree, isFilterActive } from '../workspaceFilter'
import { openWorkspaceFilter } from '../workspaceFilterActions'
import { WorkspaceFilterField } from './WorkspaceFilterField'
import { WorkspaceItem } from './WorkspaceItem'
import { useAltHeld } from './useAltHeld'
import { workspaceTreeUnfolded } from '../../../model/workspaceTree'
import { sortWorkspaceTree, toggleWorkspaceTreeFolding } from '../workspaceTreeActions'
import { isWorkspaceDropTarget } from './workspaceDrag'
import { handlePanelRowKeys, menuPlaceOf, PANEL_DROP_LINE, type PanelMenuRequest, type WorkspacePanelActions } from './workspacePanel'
import { Command } from '../../keyboard/commands'
import { useShortcutTip } from '../../keyboard/shortcutLabels'

interface WorkspaceTreeProps {
  session: Session
  renamingWorkspaceId: string | null
  renamingTabId: string | null
  actions: WorkspacePanelActions
}

const NAME_SEPARATOR = '\n'
const HEADER_BUTTON = 'flex size-[24px] cursor-pointer items-center justify-center rounded-tily text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'

const handleCloneRepository = (): void => openCloneDialog()
const handleCreateWorktree = (): void => openWorktreePicker(WorktreePickerKind.Source)
const handleKeepFocus = (event: MouseEvent): void => event.preventDefault()
const NO_CONTEXTS: Record<string, GitContext> = {}

export function WorkspaceTree({ session, renamingWorkspaceId, renamingTabId, actions }: WorkspaceTreeProps) {
  const projectsTip = useShortcutTip('Ouvrir un projet', Command.Projects)
  const worktreeTip = useShortcutTip('Créer un worktree', Command.CreateWorktree)
  const newWorkspaceTip = useShortcutTip('Nouveau workspace', Command.NewWorkspace)
  const hideSidebarTip = useShortcutTip('Masquer les workspaces', Command.ToggleSidebar)
  const sortTip = useShortcutTip('Trier par ordre alphabétique', Command.SortWorkspaces)
  const altHeld = useAltHeld()
  const treeUnfolded = altHeld && workspaceTreeUnfolded(session)
  const foldingLabel = treeUnfolded ? 'Tout replier' : 'Tout déplier'
  const foldingTip = useShortcutTip(foldingLabel, Command.ToggleWorkspaceFolding)
  const { draggingTabId, tabDropTarget, springWorkspaceIds, draggingWorkspaceId, workspaceDropTarget } = useUiStore(
    useShallow((state) => ({
      draggingTabId: state.draggingTabId,
      tabDropTarget: state.tabDropTarget,
      springWorkspaceIds: state.springWorkspaceIds,
      draggingWorkspaceId: state.draggingWorkspaceId,
      workspaceDropTarget: state.workspaceDropTarget,
    })),
  )
  const filterText = useUiStore((state) => state.workspaceFilter)
  const contexts = useHostStore((state) => (isFilterActive(filterText) ? state.contexts : NO_CONTEXTS))
  const filter = useMemo(() => (isFilterActive(filterText) ? filterWorkspaceTree(session, filterText, contexts) : null), [session, filterText, contexts])
  const agents = useAgentStore((state) => state.agents)
  const [menu, setMenu] = useState<PanelMenuRequest | null>(null)
  const namesKey = session.workspaces.map((workspace) => workspace.name).join(NAME_SEPARATOR)
  const workspaceNames = useMemo(() => namesKey.split(NAME_SEPARATOR), [namesKey])

  const handleOpenMenu = useCallback((request: PanelMenuRequest) => setMenu(request), [])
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
        {altHeld ? (
          <>
            <button type="button" className={HEADER_BUTTON} aria-label="Trier par ordre alphabétique" data-tip={sortTip} onMouseDown={handleKeepFocus} onClick={sortWorkspaceTree}>
              <Icon name={IconName.Sort} />
            </button>
            <button type="button" className={HEADER_BUTTON} aria-label={foldingLabel} data-tip={foldingTip} onMouseDown={handleKeepFocus} onClick={toggleWorkspaceTreeFolding}>
              <Icon name={treeUnfolded ? IconName.CollapseAll : IconName.ExpandAll} />
            </button>
          </>
        ) : (
          <>
          <button type="button" className={HEADER_BUTTON} aria-label="Ouvrir un projet" data-tip={projectsTip} onClick={actions.openProjects}>
            <Icon name={IconName.Project} />
          </button>
          <button type="button" className={HEADER_BUTTON} aria-label="Cloner un dépôt" data-tip="Cloner un dépôt" onClick={handleCloneRepository}>
            <Icon name={IconName.Clone} />
          </button>
          <button type="button" className={HEADER_BUTTON} aria-label="Créer un worktree" data-tip={worktreeTip} onClick={handleCreateWorktree}>
            <Icon name={IconName.Worktree} />
          </button>
          <button type="button" className={HEADER_BUTTON} aria-label="Nouveau workspace" data-tip={newWorkspaceTip} onClick={actions.newWorkspace}>
            <Icon name={IconName.Plus} />
          </button>
          </>
        )}
        <button type="button" className={HEADER_BUTTON} aria-label="Filtrer workspaces et onglets" data-tip="Filtrer workspaces et onglets" onClick={openWorkspaceFilter}>
          <Icon name={IconName.Search} />
        </button>
      </div>
      {filterText !== null && <WorkspaceFilterField text={filterText} activeWorkspaceId={session.active} />}
      <nav className="min-h-0 flex-1 overflow-auto p-[8px]" data-workspace-list="" onKeyDown={handlePanelRowKeys}>
        {filter && filter.shownWorkspaces.size === 0 && <p className="px-[6px] py-[4px] text-tily-sm text-tily-muted">Aucun résultat.</p>}
        {session.workspaces.filter((workspace) => !filter || filter.shownWorkspaces.has(workspace.id)).map((workspace) => (
          <WorkspaceItem
            key={workspace.id}
            workspace={workspace}
            workspaceNames={workspaceNames}
            selected={workspace.id === session.active}
            renaming={workspace.id === renamingWorkspaceId}
            renamingTabId={workspace.tabs.some((tab) => tab.id === renamingTabId) ? renamingTabId : null}
            springOpen={springWorkspaceIds.includes(workspace.id)}
            agents={agents}
            draggingTabId={workspace.tabs.some((tab) => tab.id === draggingTabId) ? draggingTabId : null}
            dropTarget={tabDropTarget?.workspaceId === workspace.id ? tabDropTarget : null}
            draggingSelf={workspace.id === draggingWorkspaceId}
            dropBefore={draggingWorkspaceId !== null && isWorkspaceDropTarget(workspaceDropTarget, workspace.id)}
            actions={actions}
            onOpenMenu={handleOpenMenu}
            shownTabIds={filter?.shownTabs ?? null}
            filterContext={filter?.context.has(workspace.id) ?? false}
          />
        ))}
        {draggingWorkspaceId !== null && isWorkspaceDropTarget(workspaceDropTarget) && (
          <div aria-hidden="true" className="relative h-[4px]">
            <span className={PANEL_DROP_LINE} />
          </div>
        )}
      </nav>
      <ActivityPanel session={session} />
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
