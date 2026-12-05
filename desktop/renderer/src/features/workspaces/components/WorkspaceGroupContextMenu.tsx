import { useShallow } from 'zustand/react/shallow'
import { useSessionStore } from '../../../stores/sessionStore'
import { workspaceCountLabel } from '../../../model/session'
import { canMoveGroup, findGroup, groupMembers } from '../../../model/workspaceGroups'
import type { ActionMenuItem } from '../../../components/ActionMenu'
import { FloatingMenu } from '../../../components/FloatingMenu'
import { MenuShortcut } from '../../../components/MenuShortcut'
import type { GroupMenuRequest, WorkspacePanelActions } from './workspacePanel'

interface WorkspaceGroupContextMenuProps {
  request: GroupMenuRequest
  actions: WorkspacePanelActions
  onRun: () => void
  onDismiss: () => void
}

export function WorkspaceGroupContextMenu({ request, actions, onRun, onDismiss }: WorkspaceGroupContextMenuProps) {
  const { groupId, x, y } = request
  const state = useSessionStore(
    useShallow(({ session }) =>
      session && findGroup(session, groupId)
        ? { count: groupMembers(session, groupId).length, canMoveUp: canMoveGroup(session, groupId, -1), canMoveDown: canMoveGroup(session, groupId, 1) }
        : null,
    ),
  )
  if (!state) {
    return null
  }
  const { count, canMoveUp, canMoveDown } = state
  const items: ActionMenuItem[] = [
    { id: 'new-workspace-in-group', label: 'Nouveau workspace dans le groupe', run: () => actions.newWorkspaceInGroup(groupId) },
    { id: 'rename-group', label: 'Renommer le groupe', detail: <MenuShortcut keys="F2" />, run: () => actions.startRenameGroup(groupId) },
    { id: 'group-color', label: 'Couleur…', run: () => actions.openGroupColor(groupId) },
    { id: 'move-group-up', label: 'Monter', disabled: !canMoveUp, run: () => actions.moveGroup(groupId, -1) },
    { id: 'move-group-down', label: 'Descendre', disabled: !canMoveDown, run: () => actions.moveGroup(groupId, 1) },
    { id: 'dissolve-group', label: 'Dissoudre le groupe', run: () => actions.dissolveGroup(groupId) },
    { id: 'close-group', label: count === 1 ? 'Fermer le workspace du groupe' : `Fermer les ${workspaceCountLabel(count)} du groupe`, run: () => actions.closeGroup(groupId) },
  ]
  const closingFirst = (item: ActionMenuItem): ActionMenuItem => ({
    ...item,
    run: () => {
      onRun()
      item.run()
    },
  })

  return <FloatingMenu x={x} y={y} label="Actions du groupe" items={items.map(closingFirst)} onClose={onDismiss} />
}
