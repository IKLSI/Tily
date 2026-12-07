import { memo, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { activePane, paneCountLabel, panesOf, type Tab } from '../../../model/session'
import { useTabAgents } from '../../agents/useAgentSummary'
import { AgentOwnerMark } from '../../agents/components/AgentOwnerMark'
import { AgentStateIcon } from '../../agents/components/AgentStateIcon'
import { CommandNoticeIcon } from '../../terminal/components/CommandNoticeIcon'
import { tabCommandNotice } from '../../terminal/commandNotices'
import { useCommandStore } from '../../terminal/commandStore'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { InlineNameEditor } from '../../../components/InlineNameEditor'
import { HIGHLIGHT_SHAPE, highlightStyle } from '../../../components/highlightStyle'
import { beginTabDrag, type MoveTabHandler } from './tabDrag'
import { isMenuKey } from '../../../components/menuKeys'
import type { TabMenuRequest } from './TabContextMenu'

const MIDDLE_BUTTON = 1
const CORNER = "before:pointer-events-none before:absolute before:bottom-0 before:size-[10px] before:content-[''] after:pointer-events-none after:absolute after:bottom-0 after:size-[10px] after:content-['']"
const ACTIVE_TAB = `z-10 bg-tily-panel text-tily-ink ${CORNER} before:-left-[10px] before:[background:radial-gradient(circle_at_0_0,transparent_9.5px,var(--color-tily-panel)_10px)] after:-right-[10px] after:[background:radial-gradient(circle_at_100%_0,transparent_9.5px,var(--color-tily-panel)_10px)]`
const INACTIVE_TAB = 'text-tily-muted hover:bg-tily-green-hover/70 hover:text-tily-ink'
const RENAME_KEY = 'F2'
const NEIGHBOUR_KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

const focusNeighbourTab = (tabButton: HTMLElement, offset: number): void => {
  const tabButtons = [...(tabButton.closest('[role="tablist"]')?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
  tabButtons[tabButtons.indexOf(tabButton) + offset]?.focus()
}

interface TabStripTabProps {
  tab: Tab
  workspaceId: string
  active: boolean
  dragging: boolean
  renaming: boolean
  sidebarCollapsed: boolean
  onSelect: (tabId: string) => void
  onStartRename: (tabId: string) => void
  onCommitRename: (name: string) => void
  onCancelRename: () => void
  onClose: (tabId: string) => void
  onShift: (tabId: string, offset: number) => void
  onMove: MoveTabHandler
  onOpenMenu: (request: TabMenuRequest) => void
}

export const TabStripTab = memo(function TabStripTab({ tab, workspaceId, active, dragging, renaming, sidebarCollapsed, onSelect, onStartRename, onCommitRename, onCancelRename, onClose, onShift, onMove, onOpenMenu }: TabStripTabProps) {
  const agentSummary = useTabAgents(tab)
  const commandNotice = useCommandStore((state) => tabCommandNotice(tab, state.notices))

  const handleSelect = () => onSelect(tab.id)
  const handleStartRename = () => onStartRename(tab.id)
  const handleClose = () => onClose(tab.id)
  const handleAuxClick = (event: MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) {
      event.preventDefault()
      onClose(tab.id)
    }
  }
  const handlePointerDown = (event: PointerEvent<HTMLElement>) => beginTabDrag(event, tab.id, onMove)
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    onOpenMenu({ tabId: tab.id, x: event.clientX, y: event.clientY, returnFocus: null })
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const neighbourOffset = NEIGHBOUR_KEYS[event.key]
    if (isMenuKey(event)) {
      event.preventDefault()
      const { left, bottom } = event.currentTarget.getBoundingClientRect()
      onOpenMenu({ tabId: tab.id, x: left, y: bottom, returnFocus: event.currentTarget })
    } else if (event.key === RENAME_KEY) {
      event.preventDefault()
      onStartRename(tab.id)
    } else if (neighbourOffset !== undefined && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault()
      if (event.altKey) {
        onShift(tab.id, neighbourOffset)
      } else {
        focusNeighbourTab(event.currentTarget, neighbourOffset)
      }
    }
  }

  return (
    <div
      data-drop-workspace={workspaceId}
      data-drop-tab={tab.id}
      className={`group relative -mb-px flex h-[35px] min-w-[120px] max-w-[220px] items-center rounded-t-[10px] transition-colors duration-150 ease-tily ${active ? ACTIVE_TAB : INACTIVE_TAB} ${dragging ? 'opacity-50' : ''}`}
      onAuxClick={handleAuxClick}
      onContextMenu={handleContextMenu}
    >
      {renaming ? (
        <InlineNameEditor value={tab.name} label="Nom de l’onglet" className="mx-1 my-1 min-w-0 flex-1 text-tily-sm" onCommit={onCommitRename} onCancel={onCancelRename} />
      ) : (
        <button
          type="button"
          role="tab"
          aria-selected={active}
          data-tip={`${tab.name} · ${activePane(tab).path} · ${paneCountLabel(panesOf(tab.tree).length)} · Double-clic pour renommer, glisser pour déplacer`}
          className="flex min-w-0 flex-1 cursor-pointer h-full items-center gap-1.5 pr-1 pl-3.5 text-left text-tily-sm font-medium"
          onClick={handleSelect}
          onDoubleClick={handleStartRename}
          onPointerDown={handlePointerDown}
          onKeyDown={handleKeyDown}
        >
          {agentSummary && sidebarCollapsed ? <AgentStateIcon state={agentSummary.state} tip={agentSummary.tip} /> : commandNotice && <CommandNoticeIcon notice={commandNotice} />}
          <span className={tab.color ? `min-w-0 truncate ${HIGHLIGHT_SHAPE}` : 'min-w-0 truncate'} style={highlightStyle(tab.color)}>
            {tab.name}
          </span>
          {tab.owner && <AgentOwnerMark owner={tab.owner} />}
        </button>
      )}
      <button type="button" className={`mr-1.5 flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-full text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink ${active ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}`} aria-label="Fermer l’onglet" data-tip="Fermer l’onglet" onClick={handleClose}>
        <Icon name={IconName.Close} size={10} />
      </button>
    </div>
  )
})
