import type { MouseEvent, RefObject } from 'react'
import type { Session } from '../../../model/session'
import { workspaceTreeUnfolded } from '../../../model/workspaceTree'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { Command } from '../../keyboard/commands'
import { useShortcutTip } from '../../keyboard/shortcutLabels'
import { sortWorkspaceTree, toggleWorkspaceTreeFolding } from '../workspaceTreeActions'
import { useAltHeld } from './useAltHeld'

interface WorkspaceHeaderActionsProps {
  session: Session
  moreButtonRef: RefObject<HTMLButtonElement | null>
  onNewWorkspace: () => void
  onOpenMore: () => void
}

export const HEADER_BUTTON = 'flex size-[24px] cursor-pointer items-center justify-center rounded-tily text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'

const handleKeepFocus = (event: MouseEvent): void => event.preventDefault()

export function WorkspaceHeaderActions({ session, moreButtonRef, onNewWorkspace, onOpenMore }: WorkspaceHeaderActionsProps) {
  const altHeld = useAltHeld()
  const newWorkspaceTip = useShortcutTip('Nouveau workspace', Command.NewWorkspace)
  const sortTip = useShortcutTip('Trier par ordre alphabétique', Command.SortWorkspaces)
  const treeUnfolded = altHeld && workspaceTreeUnfolded(session)
  const foldingLabel = treeUnfolded ? 'Tout replier' : 'Tout déplier'
  const foldingTip = useShortcutTip(foldingLabel, Command.ToggleWorkspaceFolding)

  return altHeld ? (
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
      <button type="button" className={HEADER_BUTTON} aria-label="Nouveau workspace" data-tip={newWorkspaceTip} onClick={onNewWorkspace}>
        <Icon name={IconName.Plus} />
      </button>
      <button ref={moreButtonRef} type="button" className={HEADER_BUTTON} aria-label="Plus d’actions" aria-haspopup="menu" data-tip="Ouvrir un projet, cloner, créer un worktree" onClick={onOpenMore}>
        <Icon name={IconName.More} />
      </button>
    </>
  )
}
