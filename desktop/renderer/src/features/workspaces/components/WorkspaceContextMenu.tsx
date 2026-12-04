import { DEFAULT_SHELL, findWorkspace, isManuallyNamed, type Session } from '../../../model/session'
import { useSessionStore } from '../../../stores/sessionStore'
import { findGroup } from '../../../model/workspaceGroups'
import type { WorktreeTarget } from '../../worktrees/worktreePaths'
import { openColorDialog } from '../../appearance/appearanceActions'
import { requestWorktreeRemoval } from '../../worktrees/worktreeActions'
import { closeOtherTabsKeepingText, closeTabsToRightKeepingText, FollowingTabs } from '../../terminal/tabLifecycle'
import type { ActionMenuItem } from '../../../components/ActionMenu'
import { FloatingMenu } from '../../../components/FloatingMenu'
import { CommandShortcut, MenuShortcut } from '../../../components/MenuShortcut'
import { Command } from '../../keyboard/commands'
import { isDetachedWindow } from '../../windows/windowRole'
import { attachWorkspace, detachWorkspace } from '../../windows/windowTransfer'
import { tabTransferItems } from './tabMenuItems'
import type { MenuPlace, PanelMenuRequest, WorkspacePanelActions } from './workspacePanel'

interface WorkspaceContextMenuProps {
  request: PanelMenuRequest
  place: MenuPlace
  actions: WorkspacePanelActions
  worktrees: WorktreeTarget[]
  onRun: () => void
  onDismiss: () => void
}

const moveItems = ({ position, count }: MenuPlace, move: (offset: number) => void): ActionMenuItem[] => [
  { id: 'move-up', label: 'Monter', detail: <CommandShortcut command={Command.MoveWorkspaceUp} />, disabled: position <= 0, run: () => move(-1) },
  { id: 'move-down', label: 'Descendre', detail: <CommandShortcut command={Command.MoveWorkspaceDown} />, disabled: position < 0 || position >= count - 1, run: () => move(1) },
]

const groupItems = (workspaceId: string, session: Session | null, actions: WorkspacePanelActions): ActionMenuItem[] => {
  const current = session ? findWorkspace(session, workspaceId)?.group : undefined
  const currentGroup = session ? findGroup(session, current) : undefined
  return [
    { id: 'new-group', label: 'Nouveau groupe avec ce workspace', run: () => actions.createGroupWith(workspaceId) },
    ...(session?.groups ?? []).filter((group) => group.id !== current).map((group) => ({ id: `join-group-${group.id}`, label: `Déplacer dans le groupe « ${group.name} »`, run: () => actions.joinGroup(workspaceId, group.id) })),
    ...(currentGroup ? [{ id: 'leave-group', label: `Retirer du groupe « ${currentGroup.name} »`, run: () => actions.leaveGroup(workspaceId) }] : []),
  ]
}

const worktreeItems = (worktrees: WorktreeTarget[]): ActionMenuItem[] =>
  worktrees.map(({ path, name, branch }) => ({ id: `remove-worktree-${path}`, label: `Supprimer le worktree « ${name} »…`, run: () => requestWorktreeRemoval(path, branch) }))

const itemsFor = ({ workspaceId, tabId }: PanelMenuRequest, place: MenuPlace, manual: boolean, session: Session | null, actions: WorkspacePanelActions): ActionMenuItem[] =>
  tabId
    ? [
        { id: 'rename-tab', label: 'Renommer', detail: <MenuShortcut keys="F2" />, run: () => actions.startRenameTab(tabId) },
        { id: 'auto-name-tab', label: 'Reprendre le nom du dossier', disabled: !manual, run: () => useSessionStore.getState().resetTabName(tabId) },
        { id: 'duplicate-tab', label: 'Dupliquer l’onglet', run: () => actions.duplicateTab(tabId) },
        { id: 'tab-color', label: 'Couleur…', run: () => openColorDialog({ workspaceId, tabId }) },
        ...moveItems(place, (offset) => actions.shiftTab(tabId, offset)),
        ...tabTransferItems(session, tabId),
        { id: 'close-tab', label: 'Fermer l’onglet', run: () => actions.closeTab(tabId) },
        { id: 'close-other-tabs', label: 'Fermer les autres onglets', disabled: place.count <= 1, run: () => closeOtherTabsKeepingText(tabId) },
        { id: 'close-tabs-below', label: 'Fermer les onglets en dessous', disabled: place.position < 0 || place.position >= place.count - 1, run: () => closeTabsToRightKeepingText(tabId, FollowingTabs.Below) },
      ]
    : [
        { id: 'rename-workspace', label: 'Renommer', detail: <MenuShortcut keys="F2" />, run: () => actions.startRenameWorkspace(workspaceId) },
        { id: 'new-tab', label: 'Nouvel onglet zsh', run: () => actions.newTabIn(workspaceId, DEFAULT_SHELL) },
        { id: 'open-notes', label: 'Notes du workspace', run: () => actions.openNotes(workspaceId) },
        { id: 'workspace-color', label: 'Couleur…', run: () => openColorDialog({ workspaceId }) },
        ...groupItems(workspaceId, session, actions),
        ...moveItems(place, (offset) => actions.moveWorkspace(workspaceId, offset)),
        { id: 'collapse-others', label: 'Replier les autres', run: () => actions.collapseOthers(workspaceId) },
        isDetachedWindow()
          ? { id: 'attach-workspace', label: 'Rattacher à la fenêtre principale', run: () => void attachWorkspace(workspaceId) }
          : { id: 'detach-workspace', label: 'Détacher dans une nouvelle fenêtre', run: () => void detachWorkspace(workspaceId) },
        { id: 'close-workspace', label: 'Fermer le workspace', run: () => actions.closeWorkspace(workspaceId) },
      ]

export function WorkspaceContextMenu({ request, place, actions, worktrees, onRun, onDismiss }: WorkspaceContextMenuProps) {
  const { x, y, tabId } = request
  const manual = useSessionStore((state) => (tabId ? isManuallyNamed(state.session, tabId) : false))
  const session = useSessionStore((state) => state.session)

  const closingFirst = (item: ActionMenuItem): ActionMenuItem => ({
    ...item,
    run: () => {
      onRun()
      item.run()
    },
  })

  return <FloatingMenu x={x} y={y} label={tabId ? 'Actions de l’onglet' : 'Actions du workspace'} items={[...itemsFor(request, place, manual, session, actions), ...worktreeItems(worktrees)].map(closingFirst)} onClose={onDismiss} />
}
