import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { nextPaneInState } from '../../agents/agentSummary'
import { useAgentStore } from '../../agents/agentStore'
import { useTabAgents } from '../../agents/useAgentSummary'
import { activePane, DEFAULT_SHELL, paneCountLabel, panesOf, type Tab } from '../../../model/session'
import { useHostStore } from '../../../stores/hostStore'
import { openWorktreeDialog } from '../../worktrees/worktreeActions'
import { AgentOwnerMark } from '../../agents/components/AgentOwnerMark'
import { AgentStateIcon } from '../../agents/components/AgentStateIcon'
import { CommandNoticeIcon } from '../../terminal/components/CommandNoticeIcon'
import { useCommandStore } from '../../terminal/commandStore'
import { commandNoticeTip, tabCommandNotice } from '../../terminal/commandNotices'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { InlineNameEditor } from '../../../components/InlineNameEditor'
import { beginTabDrag } from './tabDrag'
import { TruncatedName } from '../../../components/TruncatedName'
import { COLLAPSE_KEY, focusOwnWorkspaceRow, menuRequestFor, MOVE_KEYS, PANEL_CLOSE_BUTTON, PANEL_DROP_LINE, PANEL_HOVER_BUTTON, panelFiltered, type PanelMenuRequest, type WorkspacePanelActions } from './workspacePanel'
import { isMenuKey } from '../../../components/menuKeys'

interface WorkspaceTabRowProps {
  workspaceId: string
  tab: Tab
  siblings: string[]
  active: boolean
  renaming: boolean
  dragging: boolean
  dropBefore: boolean
  currentPaneId: string | undefined
  actions: WorkspacePanelActions
  onOpenMenu: (request: PanelMenuRequest) => void
}

const MIDDLE_BUTTON = 1
const JOIN_TARGET = '[data-join]'
const LEAD = 'flex w-[14px] shrink-0 translate-y-px items-center justify-center text-tily-muted'
const SHELL_LABELS: Record<string, string> = { bash: 'bash' }
const SHELL_NAMES: Record<string, string> = { bash: 'bash' }

const WORKTREE_TIP = 'Créer un worktree de ce projet'
const NO_REPOSITORY_TIP = 'Pane actif hors d’un dépôt Git'

export function WorkspaceTabRow({ workspaceId, tab, siblings, active, renaming, dragging, dropBefore, currentPaneId, actions, onOpenMenu }: WorkspaceTabRowProps) {
  const summary = useTabAgents(tab)
  const pane = activePane(tab)
  const shell = pane.shell
  const inRepository = useHostStore((state) => state.contexts[pane.id]?.isRepository === true)
  const commandNotice = useCommandStore((state) => tabCommandNotice(tab, state.notices))
  const customShell = shell === DEFAULT_SHELL ? null : shell
  const tip = [tab.name, pane.path, customShell && (SHELL_NAMES[customShell] ?? customShell), paneCountLabel(panesOf(tab.tree).length), summary?.tip ?? (commandNotice && commandNoticeTip(commandNotice))].filter(Boolean).join(' · ')
  const rowState = active ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-ink-soft hover:bg-tily-raised hover:text-tily-ink'
  const lead = summary ? <AgentStateIcon state={summary.state} tip={summary.tip} /> : commandNotice ? <CommandNoticeIcon notice={commandNotice} /> : <span aria-hidden="true" className="size-[6px] rounded-full bg-current opacity-40" />

  const joinTargetOf = (event: MouseEvent): string | undefined =>
    summary && event.target instanceof Element && event.target.closest(JOIN_TARGET) ? nextPaneInState([tab], useAgentStore.getState().agents, summary.state, currentPaneId) : undefined
  const handleClick = (event: MouseEvent) => {
    const paneId = joinTargetOf(event)
    if (paneId) {
      actions.joinPane(paneId)
    } else {
      actions.selectTab(workspaceId, tab.id)
    }
  }
  const handleRename = () => actions.startRenameTab(tab.id)
  const handleClose = () => actions.closeTab(tab.id)
  const handleCreateWorktree = () => {
    if (inRepository) {
      openWorktreeDialog(pane.path)
    }
  }
  const handleAuxClick = (event: MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) {
      event.preventDefault()
      actions.closeTab(tab.id)
    }
  }
  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!panelFiltered()) {
      beginTabDrag(event, tab.id, actions.moveTab)
    }
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moveOffset = MOVE_KEYS[event.key]
    if (event.key === 'F2') {
      event.preventDefault()
      handleRename()
    } else if (isMenuKey(event)) {
      event.preventDefault()
      onOpenMenu(menuRequestFor(event, workspaceId, tab.id))
    } else if (event.altKey && moveOffset !== undefined) {
      event.preventDefault()
      actions.shiftTab(tab.id, moveOffset)
    } else if (!event.altKey && event.key === COLLAPSE_KEY) {
      event.preventDefault()
      focusOwnWorkspaceRow(event.currentTarget)
    }
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    onOpenMenu({ workspaceId, tabId: tab.id, x: event.clientX, y: event.clientY, returnFocus: null })
  }
  const stopPropagation = (event: MouseEvent) => event.stopPropagation()

  return (
    <li className="relative">
      {dropBefore && <span aria-hidden="true" className={PANEL_DROP_LINE} />}
      <div
        data-drop-workspace={workspaceId}
        data-drop-tab={tab.id}
        className={`group relative flex h-[26px] items-center rounded-tily pr-[2px] pl-[6px] select-none before:absolute before:top-0 before:-left-[8px] before:h-[13px] before:w-[8px] before:rounded-bl-[2px] before:border-b before:border-l before:border-tily-line transition-colors duration-150 ${rowState} ${dragging ? 'opacity-40' : ''}`}
        onContextMenu={handleContextMenu}
      >
        {renaming ? (
          <span className="flex min-w-0 flex-1 items-center gap-[8px]" onContextMenu={stopPropagation}>
            <span className={LEAD}>{lead}</span>
            <InlineNameEditor value={tab.name} label="Nom de l’onglet" className="h-[22px] min-w-0 flex-1 text-tily-sm" onCommit={actions.commitRenameTab} onCancel={actions.cancelRenameTab} />
          </span>
        ) : (
          <button
            type="button"
            aria-current={active || undefined}
            data-panel-row=""
            data-tip={tip}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[8px] text-left text-tily-sm"
            onClick={handleClick}
            onDoubleClick={handleRename}
            onAuxClick={handleAuxClick}
            onPointerDown={handlePointerDown}
            onKeyDown={handleKeyDown}
          >
            <span className={LEAD} data-join={summary ? true : undefined}>
              {lead}
            </span>
            <TruncatedName name={tab.name} siblings={siblings} className="flex-1" highlight={tab.color} />
            {tab.owner && <AgentOwnerMark owner={tab.owner} />}
            {customShell && <span className="shrink-0 text-tily-xs text-tily-muted/70 @max-[260px]:hidden">{SHELL_LABELS[customShell] ?? customShell}</span>}
          </button>
        )}
        <button type="button" className={PANEL_HOVER_BUTTON} data-tip={inRepository ? WORKTREE_TIP : NO_REPOSITORY_TIP} aria-label={`Créer un worktree depuis l’onglet ${tab.name}`} aria-disabled={!inRepository} onClick={handleCreateWorktree}>
          <Icon name={IconName.Worktree} size={11} />
        </button>
        <button type="button" className={PANEL_CLOSE_BUTTON} data-tip="Fermer l’onglet" aria-label={`Fermer l’onglet ${tab.name}`} onClick={handleClose}>
          <Icon name={IconName.Close} size={10} />
        </button>
      </div>
    </li>
  )
}
