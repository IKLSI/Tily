import { MenuAlign } from '../../../components/menuAlign'
import { PaneHeaderControls } from './PaneHeaderControls'
import { memo, useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { OpenTarget, type ShellProfile } from '../../../bridge/messages'
import { DEFAULT_SHELL, SplitAxis, type Pane } from '../../../model/session'
import { useHostStore } from '../../../stores/hostStore'
import { usePaneStore } from '../paneStore'
import { copyPanePath, openPaneFolder, queryContext } from '../contextActions'
import { clearPaneScrollback, copyLastCommandOutput, copyPaneSelection, focusPane, hasPaneSelection, pasteIntoPane, selectAllInPane, setPaneTerminalTabbable } from '../terminalActions'
import { movePaneToNewTab } from '../tabLifecycle'
import { openDevServer } from '../../browser/browserActions'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { ActionMenu } from '../../../components/ActionMenu'
import { PANE_HEADER_BUTTON, REVEALED_ON_HOVER } from '../../../components/paneHeaderStyles'
import { TerminalPane } from './TerminalPane'
import { AgentOwnerMark } from '../../agents/components/AgentOwnerMark'
import { BranchEditMergeRequestButton } from '../../forge/components/BranchEditMergeRequestButton'
import { MergeRequestPill } from '../../forge/components/MergeRequestPill'
import { PaneOverlay } from './PaneOverlay'
import { PaneSearchBar } from './PaneSearchBar'
import { useUiStore } from '../../../stores/uiStore'
import { beginPaneDrag } from '../paneDrag'
import { TerminalContextMenu, type TerminalMenuActions, type TerminalMenuRequest } from './TerminalContextMenu'

interface PaneViewProps {
  pane: Pane
  active: boolean
  alone?: boolean
  zoomed: boolean
  onToggleZoom: (paneId: string) => void
  onFocus: (paneId: string) => void
  onClose: (paneId: string) => void
  onSplit: (paneId: string, axis: SplitAxis) => void
  shells: ShellProfile[]
  onRestart: (paneId: string) => void
  onRestartIn: (paneId: string, path: string) => void
  onChangeShell: (paneId: string, shellId: string) => void
  onDismissState: (paneId: string) => void
}

const BUTTON_SELECTOR = 'button'
const PATH_COPIED_DURATION_MS = 1400

const HOME_PREFIX = /^\/Users\/[^/]+/

const shortPath = (path: string): string => path.replace(HOME_PREFIX, '~')

const NO_DEV_SERVERS: string[] = []

const TRAILING_SLASH = /\/$/

const addressOf = (url: string): string => url.replace(TRAILING_SLASH, '')

export const PaneView = memo(function PaneView({ pane, active, alone = false, zoomed, onToggleZoom, onFocus, onClose, onSplit, shells, onRestart, onRestartIn, onChangeShell, onDismissState }: PaneViewProps) {
  const paneState = usePaneStore((state) => state.states[pane.id])
  const context = useHostStore((state) => state.contexts[pane.id])
  const devServers = usePaneStore((state) => state.devServers[pane.id]) ?? NO_DEV_SERVERS
  const searching = useUiStore((state) => state.paneSearchId === pane.id)
  const [devServerMenuOpen, setDevServerMenuOpen] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const [pathCopied, setPathCopied] = useState(false)
  const devServerButtonRef = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<TerminalMenuRequest | null>(null)

  useEffect(() => {
    if (!pathCopied) {
      return
    }
    const timer = setTimeout(() => setPathCopied(false), PATH_COPIED_DURATION_MS)
    return () => clearTimeout(timer)
  }, [pathCopied])

  useEffect(() => {
    queryContext(pane.id)
  }, [pane.id])

  const covered = paneState !== undefined
  useEffect(() => {
    setPaneTerminalTabbable(pane.id, !covered)
  }, [pane.id, covered])

  const handleHeaderMouseDown = () => onFocus(pane.id)
  const handleHeaderPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!(event.target instanceof Element && event.target.closest(BUTTON_SELECTOR))) {
      beginPaneDrag(event, pane.id)
    }
  }
  const handleHeaderDoubleClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element && event.target.closest(BUTTON_SELECTOR))) {
      onToggleZoom(pane.id)
    }
  }
  const handleToggleZoom = () => onToggleZoom(pane.id)
  const handleFocusWithin = () => {
    if (!active) {
      onFocus(pane.id)
    }
  }
  const handleRestart = () => onRestart(pane.id)
  const handleRestartIn = (path: string) => onRestartIn(pane.id, path)
  const handleDismissState = () => onDismissState(pane.id)
  const handleChangeShell = (shellId: string) => onChangeShell(pane.id, shellId)
  const [singleDevServer] = devServers
  const handleOpenDevServer = () => {
    if (devServers.length > 1) {
      setDevServerMenuOpen(true)
    } else if (singleDevServer) {
      openDevServer(pane.id, singleDevServer)
    }
  }
  const handleCloseDevServerMenu = useCallback(() => {
    setDevServerMenuOpen(false)
    devServerButtonRef.current?.focus()
  }, [])
  const devServerItems = devServers.map((url) => ({
    id: url,
    label: addressOf(url),
    run: () => {
      setDevServerMenuOpen(false)
      openDevServer(pane.id, url)
    },
  }))
  const devServerTip = devServers.length > 1 ? `${devServers.length} serveurs de dev détectés : choisir lequel ouvrir dans un navigateur à côté` : `Serveur de dev détecté : ouvrir ${singleDevServer ?? ''} dans un navigateur à côté`
  const handleCopyPath = () => {
    copyPanePath(pane.id)
    setPathCopied(true)
  }
  const handleToggleMoreMenu = () => setMoreMenuOpen((open) => !open)
  const handleCloseMoreMenu = useCallback(() => {
    setMoreMenuOpen(false)
    moreButtonRef.current?.focus()
  }, [])
  const handleOpenEditor = () => openPaneFolder(pane.id, OpenTarget.Editor)
  const handleOpenExplorer = () => openPaneFolder(pane.id, OpenTarget.Explorer)
  const moreItems = [
    {
      id: 'editor',
      label: 'Ouvrir dans l’éditeur',
      run: () => {
        setMoreMenuOpen(false)
        handleOpenEditor()
      },
    },
    {
      id: 'explorer',
      label: 'Ouvrir dans l’explorateur',
      run: () => {
        setMoreMenuOpen(false)
        handleOpenExplorer()
      },
    },
  ]
  const handleContextMenu = (x: number, y: number) => setMenu({ x, y })
  const handleDismissMenu = useCallback(() => {
    setMenu(null)
    focusPane(pane.id)
  }, [pane.id])
  const handleSplitSideBySide = () => onSplit(pane.id, SplitAxis.Horizontal)
  const handleSplitTopBottom = () => onSplit(pane.id, SplitAxis.Vertical)
  const handleClose = () => onClose(pane.id)
  const menuActions: TerminalMenuActions = {
    copy: () => copyPaneSelection(pane.id),
    copyLastOutput: () => copyLastCommandOutput(pane.id),
    paste: () => pasteIntoPane(pane.id),
    selectAll: () => selectAllInPane(pane.id),
    clearScrollback: () => clearPaneScrollback(pane.id),
    splitSideBySide: handleSplitSideBySide,
    splitTopBottom: handleSplitTopBottom,
    toggleZoom: handleToggleZoom,
    moveToNewTab: () => movePaneToNewTab(pane.id),
    close: handleClose,
  }
  const revealed = active ? '' : REVEALED_ON_HOVER

  return (
    <section
      data-pane-id={pane.id}
      className={`grid h-full min-h-0 grid-cols-1 grid-rows-[30px_minmax(0,1fr)] overflow-hidden rounded-tily-lg border bg-tily-terminal transition-[border-color,box-shadow] duration-200 ease-tily ${active && !alone ? 'border-tily-green/60 shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-tily-green)_25%,transparent)]' : 'border-tily-line'}`}
      onFocus={handleFocusWithin}
    >
      <header
        className="group @container flex items-center gap-1 bg-tily-panel px-2 text-tily-xs text-tily-muted select-none"
        onMouseDown={handleHeaderMouseDown}
        onPointerDown={handleHeaderPointerDown}
        onDoubleClick={handleHeaderDoubleClick}
      >
        <span className="flex min-w-0 flex-1 items-baseline gap-1">
          {pane.shell !== DEFAULT_SHELL && <span className="mr-1 min-w-[2em] truncate text-tily-muted">{pane.shell}</span>}
          {pane.owner && (
            <span className="flex min-w-0 self-center">
              <AgentOwnerMark owner={pane.owner} />
            </span>
          )}
          <span
            className={`min-w-0 cursor-pointer truncate whitespace-nowrap transition-colors duration-200 ${pathCopied ? 'animate-[path-copied_1.4s_ease-out] text-tily-green-deep' : 'text-tily-ink-soft hover:text-tily-ink'}`}
            data-tip={`Copier le chemin ${pane.path}`}
            onClick={handleCopyPath}
          >
            {pathCopied ? 'Chemin copié ✓' : shortPath(pane.path)}
          </span>
        </span>
        {context?.branch && <MergeRequestPill path={pane.path} branch={context.branch} className="@max-[520px]:hidden" />}
        {context?.branch && <BranchEditMergeRequestButton path={pane.path} branch={context.branch} className="@max-[520px]:hidden" />}
        {singleDevServer && (
          <div className="relative flex">
            <button
              ref={devServerButtonRef}
              type="button"
              className={`${PANE_HEADER_BUTTON} text-tily-green`}
              data-tip={devServerTip}
              aria-label={devServerTip}
              aria-haspopup={devServers.length > 1 ? 'menu' : undefined}
              aria-expanded={devServers.length > 1 ? devServerMenuOpen : undefined}
              onClick={handleOpenDevServer}
            >
              <Icon name={IconName.Globe} />
            </button>
            {devServerMenuOpen && devServers.length > 1 && <ActionMenu label="Serveurs de dev détectés" items={devServerItems} align={MenuAlign.Right} onClose={handleCloseDevServerMenu} />}
          </div>
        )}
        <PaneHeaderControls paneId={pane.id} active={active} zoomed={zoomed} splitClassName="ml-3" onSplit={onSplit} onToggleZoom={onToggleZoom} onClose={onClose}>
          <div className={`relative ml-3 flex @max-[280px]:hidden ${revealed}`}>
            <button ref={moreButtonRef} type="button" className={PANE_HEADER_BUTTON} data-tip="Plus d’actions" aria-label="Plus d’actions" aria-haspopup="menu" aria-expanded={moreMenuOpen} onClick={handleToggleMoreMenu}>
              <Icon name={IconName.More} size={16} />
            </button>
            {moreMenuOpen && <ActionMenu label="Plus d’actions" items={moreItems} align={MenuAlign.Right} onClose={handleCloseMoreMenu} />}
          </div>
        </PaneHeaderControls>
      </header>
      <div className="relative min-h-0">
        <TerminalPane pane={pane} active={active} onFocus={onFocus} onContextMenu={handleContextMenu} />
        {searching && <PaneSearchBar paneId={pane.id} />}
        {paneState && <PaneOverlay state={paneState} active={active} shells={shells} onRestart={handleRestart} onRestartIn={handleRestartIn} onChangeShell={handleChangeShell} onDismiss={handleDismissState} onClose={handleClose} />}
      </div>
      {menu && <TerminalContextMenu request={menu} canCopy={hasPaneSelection(pane.id)} zoomed={zoomed} actions={menuActions} onDismiss={handleDismissMenu} />}
    </section>
  )
})
