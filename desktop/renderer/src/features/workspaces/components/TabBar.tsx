import { Fragment, memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type WheelEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ShellProfile } from '../../../bridge/messages'
import { BrowserPlacement, openBrowser } from '../../browser/browserActions'
import { DEFAULT_SHELL, type Workspace } from '../../../model/session'
import { useSessionStore } from '../../../stores/sessionStore'
import { useUiStore } from '../../../stores/uiStore'
import { closeTabsToRightKeepingText } from '../../terminal/tabLifecycle'
import { focusActivePaneIfLost } from '../../explorer/fileExplorerActions'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { ShellMenu } from '../../terminal/components/ShellMenu'
import { TabContextMenu, type TabMenuActions, type TabMenuRequest } from './TabContextMenu'
import { isDropTarget, type MoveTabHandler } from './tabDrag'
import { isMenuKey } from '../../../components/menuKeys'
import { TabStripTab } from './TabStripTab'
import { Command } from '../../keyboard/commands'
import { usePanelShortcuts, useShortcutText, withShortcut } from '../../keyboard/shortcutLabels'

interface TabBarProps {
  workspace: Workspace
  shells: ShellProfile[]
  renamingTabId: string | null
  panelOpen: boolean
  onTogglePanel: () => void
  onSelect: (tabId: string) => void
  onStartRename: (tabId: string) => void
  onCommitRename: (name: string) => void
  onCancelRename: () => void
  onClose: (tabId: string) => void
  onCloseOthers: (tabId: string) => void
  onShift: (tabId: string, offset: number) => void
  onDuplicate: (tabId: string) => void
  onNew: (shellId: string) => void
  onMove: MoveTabHandler
}


const tabSelector = (tabId: string): string => `[data-drop-tab="${tabId}"]`
const FADE_WIDTH = '24px'
const FADE_TOLERANCE_PX = 8
const NO_FADE = { start: false, end: false }

interface StripFade {
  start: boolean
  end: boolean
}

const fadeOf = (strip: HTMLElement): StripFade => ({
  start: strip.scrollLeft > FADE_TOLERANCE_PX,
  end: strip.scrollWidth - strip.scrollLeft - strip.clientWidth > FADE_TOLERANCE_PX,
})

const maskOf = ({ start, end }: StripFade): string | undefined => {
  if (!start && !end) {
    return undefined
  }
  const head = start ? `transparent, black ${FADE_WIDTH}` : 'black'
  const tail = end ? `black calc(100% - ${FADE_WIDTH}), transparent` : 'black'
  return `linear-gradient(to right, ${head}, ${tail})`
}

export const TabBar = memo(function TabBar({ workspace, shells, renamingTabId, panelOpen, onTogglePanel, onSelect, onStartRename, onCommitRename, onCancelRename, onClose, onCloseOthers, onShift, onDuplicate, onNew, onMove }: TabBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const newTabShortcut = useShortcutText(Command.NewTab)
  const panelShortcuts = usePanelShortcuts()
  const [tabMenu, setTabMenu] = useState<TabMenuRequest | null>(null)
  const [fade, setFade] = useState<StripFade>(NO_FADE)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const pressedEmptyRef = useRef(false)
  const { draggingTabId, tabDropTarget } = useUiStore(useShallow((state) => ({ draggingTabId: state.draggingTabId, tabDropTarget: state.tabDropTarget })))
  const sidebarCollapsed = useSessionStore((state) => state.session?.sidebarCollapsed ?? false)
  const activeIndex = workspace.tabs.findIndex((tab) => tab.id === workspace.active)

  const updateFade = (strip: HTMLElement) => {
    const next = fadeOf(strip)
    setFade((current) => (current.start === next.start && current.end === next.end ? current : next))
  }

  useEffect(() => {
    const strip = stripRef.current
    if (!strip) {
      return
    }
    const revealActiveTab = () => {
      strip.querySelector(tabSelector(workspace.active))?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      updateFade(strip)
    }
    const observer = new ResizeObserver(revealActiveTab)
    observer.observe(strip)
    return () => observer.disconnect()
  }, [workspace.active, workspace.tabs.length, activeIndex])

  const handleNewDefault = () => onNew(DEFAULT_SHELL)
  const isEmptyArea = (event: MouseEvent<HTMLDivElement>) => event.target === event.currentTarget || event.target === stripRef.current
  const handleBarMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.detail === 1) {
      pressedEmptyRef.current = isEmptyArea(event)
    }
  }
  const handleEmptyDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (pressedEmptyRef.current && isEmptyArea(event)) {
      handleNewDefault()
    }
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    setMenuOpen(true)
  }
  const handleAddKeyDown = (event: KeyboardEvent) => {
    if (isMenuKey(event)) {
      event.preventDefault()
      setMenuOpen(true)
    }
  }
  const handleCloseMenu = useCallback(() => {
    setMenuOpen(false)
    addButtonRef.current?.focus()
  }, [])
  const handleSelectShell = (shellId: string) => {
    setMenuOpen(false)
    onNew(shellId)
  }
  const handleNewBrowser = () => {
    setMenuOpen(false)
    openBrowser(BrowserPlacement.Tab)
  }
  const tabMenuPosition = tabMenu ? workspace.tabs.findIndex((tab) => tab.id === tabMenu.tabId) : -1
  const tabMenuActions: TabMenuActions = { rename: onStartRename, shift: onShift, duplicate: onDuplicate, close: onClose, closeOthers: onCloseOthers, closeToRight: closeTabsToRightKeepingText }
  const handleRunTabMenu = useCallback(() => {
    setTabMenu(null)
    requestAnimationFrame(focusActivePaneIfLost)
  }, [])
  const handleDismissTabMenu = useCallback(() => {
    const returnFocus = tabMenu?.returnFocus
    setTabMenu(null)
    if (returnFocus?.isConnected) {
      returnFocus.focus()
    }
  }, [tabMenu])
  const handleStripScroll = () => {
    if (stripRef.current) {
      updateFade(stripRef.current)
    }
  }
  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (stripRef.current && event.deltaY !== 0) {
      stripRef.current.scrollLeft += event.deltaY
    }
  }
  const dropLine = (targeted: boolean) => `h-6 w-0.5 shrink-0 rounded-tily-sm ${targeted ? 'bg-tily-focus' : 'bg-transparent'}`

  return (
    <div data-drop-workspace={workspace.id} className="flex h-[43px] shrink-0 items-end gap-1 px-3 pt-[8px] select-none" onMouseDown={handleBarMouseDown} onDoubleClick={handleEmptyDoubleClick}>
      <div ref={stripRef} role="tablist" className="flex min-w-0 items-end gap-0.5 overflow-x-auto [scrollbar-width:none]" style={{ maskImage: maskOf(fade) }} onWheel={handleWheel} onScroll={handleStripScroll}>
        {workspace.tabs.map((tab) => {
          return (
            <Fragment key={tab.id}>
              <span aria-hidden="true" className={dropLine(isDropTarget(tabDropTarget, workspace.id, tab.id))} />
              <TabStripTab
                tab={tab}
                workspaceId={workspace.id}
                active={tab.id === workspace.active}
                dragging={draggingTabId === tab.id}
                renaming={tab.id === renamingTabId}
                sidebarCollapsed={sidebarCollapsed}
                onSelect={onSelect}
                onStartRename={onStartRename}
                onCommitRename={onCommitRename}
                onCancelRename={onCancelRename}
                onClose={onClose}
                onShift={onShift}
                onMove={onMove}
                onOpenMenu={setTabMenu}
              />
            </Fragment>
          )
        })}
        <span aria-hidden="true" className={dropLine(isDropTarget(tabDropTarget, workspace.id))} />
      </div>
      <div className="relative shrink-0">
        <button
          ref={addButtonRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Nouvel onglet"
          className="mb-1 flex size-[28px] cursor-pointer items-center justify-center rounded-tily text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink"
          data-tip={`Nouvel onglet zsh (${newTabShortcut ? `${newTabShortcut} ; ` : ''}clic droit : choisir le shell ou un navigateur ; double-clic dans l’espace vide de la barre : nouvel onglet)`}
          onClick={handleNewDefault}
          onContextMenu={handleContextMenu}
          onKeyDown={handleAddKeyDown}
        >
          <Icon name={IconName.Plus} />
        </button>
        {menuOpen && <ShellMenu shells={shells} onSelect={handleSelectShell} onBrowser={handleNewBrowser} onClose={handleCloseMenu} />}
      </div>
      {!panelOpen && (
        <button
          type="button"
          aria-label="Afficher le panneau de droite"
          className="mb-1 ml-auto flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-tily text-xs text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink"
          data-tip={withShortcut('Afficher le panneau Fichiers / Git / Notes', panelShortcuts)}
          onClick={onTogglePanel}
        >
          <Icon name={IconName.Explorer} className="translate-y-px" />
        </button>
      )}
      {tabMenu && (
        <TabContextMenu
          request={tabMenu}
          position={tabMenuPosition}
          count={workspace.tabs.length}
          actions={tabMenuActions}
          onRun={handleRunTabMenu}
          onDismiss={handleDismissTabMenu}
        />
      )}
    </div>
  )
})
