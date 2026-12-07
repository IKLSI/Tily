import { isMenuKey } from '../../../components/menuKeys'
import { listTarget } from '../../../components/listNavigation'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { GitDiffSource, type GitState } from '../../../bridge/gitMessages'
import { changeMenu, changeMenuLabel, discardSelection, toggleSelection } from '../gitChangeMenu'
import { focusGitPanel, focusGitRow } from '../gitFocus'
import { plural } from '../gitLabels'
import { discardChanges, openGitMenu, openInEditor, resolveConflict, stageChanges, unstageChanges } from '../gitRequests'
import { changeRows, GitRowGroup, GitSelectMode, nextSelection, openChangeRow, rowKey, type GitChangeRow, type GitRowHandlers } from '../gitRows'
import { useGitStore } from '../gitStore'
import { GitCommitBox } from './GitCommitBox'
import { GitFileRow } from './GitFileRow'
import { GitGroupHeader } from './GitGroupHeader'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { ROW_ACTION } from '../../right-panel/components/rightPanelStyles'

interface GitChangesViewProps {
  state: GitState
  busy: string | null
  footer: ReactNode
}

const KEYBOARD_TIP = 'Entrée : diff · Espace : stage ou unstage · Suppr : abandonner · Ctrl ou Maj + clic : sélection multiple · clic droit : actions'
const MENU_OFFSET_PX = 16

const hiddenNote = (shown: number, total: number) =>
  total > shown ? <p className="py-[2px] pl-[30px] text-tily-xs text-tily-muted italic">{`… et ${plural(total - shown, 'autre fichier non affiché', 'autres fichiers non affichés')}`}</p> : null

const applySelection = (rows: GitChangeRow[], row: GitChangeRow, mode: GitSelectMode): void => {
  const { changeSelection, setChangeSelection } = useGitStore.getState()
  const { keys, anchor } = changeSelection
  const keepAnchor = mode === GitSelectMode.Range && rows.some((candidate) => candidate.key === anchor)
  setChangeSelection({ keys: nextSelection(rows.map((candidate) => candidate.key), keys, anchor, row.key, mode), anchor: keepAnchor ? anchor : row.key })
}

const actedRows = (rows: GitChangeRow[], row: GitChangeRow): GitChangeRow[] => {
  const { keys } = useGitStore.getState().changeSelection
  return keys.has(row.key) ? rows.filter((candidate) => keys.has(candidate.key)) : [row]
}

const openSelectionMenu = (rows: GitChangeRow[], row: GitChangeRow, x: number, y: number): void => {
  const { state, changeSelection, setChangeSelection } = useGitStore.getState()
  if (!state) {
    return
  }
  if (!changeSelection.keys.has(row.key)) {
    setChangeSelection({ keys: new Set([row.key]), anchor: row.key })
  }
  const selected = actedRows(rows, row)
  const restoreFocus = () => {
    if (!focusGitRow(row.key)) {
      focusGitPanel()
    }
  }
  openGitMenu({ x, y, label: changeMenuLabel(selected), items: changeMenu(selected, state), restoreFocus })
}

interface PendingAdvance {
  gone: string[]
  target: string
}

const advanceTarget = (rows: GitChangeRow[], acted: GitChangeRow[]): string | null => {
  const actedKeys = new Set(acted.map((row) => row.key))
  const indexes = acted.map((row) => rows.findIndex((candidate) => candidate.key === row.key)).filter((index) => index >= 0)
  const first = acted[0]
  if (!first || indexes.length === 0) {
    return null
  }
  const sameGroup = (row: GitChangeRow) => row.group === first.group && !actedKeys.has(row.key)
  const after = rows.slice(Math.max(...indexes) + 1).find(sameGroup)
  const before = rows.slice(0, Math.min(...indexes)).findLast(sameGroup)
  return (after ?? before)?.key ?? null
}

export function GitChangesView({ state, busy, footer }: GitChangesViewProps) {
  const { file, commit, selection } = useGitStore(useShallow((store) => ({ file: store.file, commit: store.commit, selection: store.changeSelection.keys })))
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const pendingAdvance = useRef<PendingAdvance | null>(null)
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<GitRowGroup>>(new Set())
  const rows = useMemo(
    () => changeRows(state.conflicts, state.staged, state.unstaged).filter((row) => !collapsedGroups.has(row.group)),
    [state.conflicts, state.staged, state.unstaged, collapsedGroups],
  )
  const selectedKey = file && !commit ? rowKey(file.source === GitDiffSource.Staged ? GitRowGroup.Staged : GitRowGroup.Unstaged, file.path) : null
  const focusableKey = rows.find((row) => row.key === focusKey)?.key ?? rows.find((row) => row.key === selectedKey)?.key ?? rows[0]?.key
  const highlighted = useMemo(() => (rows.some((row) => selection.has(row.key)) ? selection : new Set(selectedKey ? [selectedKey] : [])), [rows, selection, selectedKey])
  const prepareAdvance = useCallback((all: GitChangeRow[], acted: GitChangeRow[]) => {
    const target = advanceTarget(all, acted)
    pendingAdvance.current = target ? { gone: acted.map((row) => row.key), target } : null
  }, [])
  useEffect(() => {
    const pending = pendingAdvance.current
    if (!pending || pending.gone.some((key) => rows.some((row) => row.key === key))) {
      return
    }
    pendingAdvance.current = null
    const row = rows.find((candidate) => candidate.key === pending.target)
    if (!row) {
      return
    }
    setFocusKey(row.key)
    applySelection(rows, row, GitSelectMode.Replace)
    if (!row.conflict) {
      openChangeRow(row)
    }
    focusGitRow(row.key)
  }, [rows])
  const handlers: GitRowHandlers = useMemo(
    () => ({
      open: openChangeRow,
      stage: (change) => {
        prepareAdvance(rows, rows.filter((row) => row.change === change))
        stageChanges([change])
      },
      unstage: (change) => {
        prepareAdvance(rows, rows.filter((row) => row.change === change))
        unstageChanges([change])
      },
      discard: (change) => discardChanges([change], 1),
      edit: openInEditor,
      resolve: resolveConflict,
      select: (row, mode) => {
        setFocusKey(row.key)
        applySelection(rows, row, mode)
        if (mode === GitSelectMode.Replace && !row.conflict) {
          openChangeRow(row)
        }
      },
      menu: (row, x, y) => {
        setFocusKey(row.key)
        openSelectionMenu(rows, row, x, y)
      },
    }),
    [rows, prepareAdvance],
  )
  const empty = state.conflicts.length + state.stagedTotal + state.unstagedTotal === 0
  const toggleGroup = (group: GitRowGroup) =>
    setCollapsedGroups((current) => {
      const next = new Set(current)
      if (!next.delete(group)) {
        next.add(group)
      }
      return next
    })

  const moveTo = (row: GitChangeRow | undefined, extend: boolean) => {
    if (!row) {
      return
    }
    pendingAdvance.current = null
    setFocusKey(row.key)
    focusGitRow(row.key)
    applySelection(rows, row, extend ? GitSelectMode.Range : GitSelectMode.Replace)
    if (!extend && !row.conflict) {
      openChangeRow(row)
    }
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    const index = rows.findIndex((row) => row.key === target.dataset.gitRow)
    const current = rows[index]
    const step = listTarget(event.key, rows, index)
    if (event.ctrlKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
      useGitStore.getState().setChangeSelection({ keys: new Set(rows.map((row) => row.key)), anchor: current?.key ?? rows[0]?.key ?? null })
    } else if (step !== null) {
      moveTo(step, event.shiftKey)
    } else if (!current) {
      return
    } else if (event.key === 'Enter') {
      openChangeRow(current)
    } else if (event.key === ' ') {
      const acted = actedRows(rows, current)
      prepareAdvance(rows, acted)
      toggleSelection(acted)
    } else if (event.key === 'Delete') {
      discardSelection(actedRows(rows, current))
    } else if (isMenuKey(event)) {
      const { left, bottom } = target.getBoundingClientRect()
      handlers.menu(current, left + MENU_OFFSET_PX, bottom)
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }
  const handleStageAll = () => stageChanges([])
  const handleUnstageAll = () => unstageChanges([])
  const handleDiscardAll = () => discardChanges([], state.unstagedTotal)
  const renderRows = (group: GitRowGroup) =>
    rows
      .filter((row) => row.group === group)
      .map((row) => <GitFileRow key={row.key} row={row} selected={highlighted.has(row.key)} focusable={row.key === focusableKey} handlers={handlers} />)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="listbox" aria-label="Modifications du dépôt" aria-multiselectable="true" className="min-h-0 flex-1 overflow-auto py-[4px]" onKeyDown={handleKeyDown}>
        {empty && <p className="px-[12px] py-[6px] text-tily-sm text-tily-muted italic">Arbre de travail propre.</p>}
        {state.conflicts.length > 0 && (
          <>
            <GitGroupHeader title="Conflits" count={state.conflicts.length} tip="Ouvrez chaque fichier dans l’éditeur, résolvez-le puis marquez-le résolu" />
            {renderRows(GitRowGroup.Conflict)}
          </>
        )}
        {state.stagedTotal > 0 && (
          <>
            <GitGroupHeader title="Staged" count={state.stagedTotal} tip={KEYBOARD_TIP} collapsed={collapsedGroups.has(GitRowGroup.Staged)} onToggle={() => toggleGroup(GitRowGroup.Staged)}>
              <button type="button" className={ROW_ACTION} aria-label="Unstage de tout" data-tip="Unstage de tout" onClick={handleUnstageAll}>
                <Icon name={IconName.Minus} />
              </button>
            </GitGroupHeader>
            {renderRows(GitRowGroup.Staged)}
            {!collapsedGroups.has(GitRowGroup.Staged) && hiddenNote(state.staged.length, state.stagedTotal)}
          </>
        )}
        {state.unstagedTotal > 0 && (
          <>
            <GitGroupHeader title="Unstaged" count={state.unstagedTotal} tip={KEYBOARD_TIP} collapsed={collapsedGroups.has(GitRowGroup.Unstaged)} onToggle={() => toggleGroup(GitRowGroup.Unstaged)}>
              <button type="button" className={`${ROW_ACTION} hover:text-tily-error`} aria-label="Tout abandonner" data-tip="Abandonner toutes les modifications unstaged" onClick={handleDiscardAll}>
                <Icon name={IconName.Discard} />
              </button>
              <button type="button" className={ROW_ACTION} aria-label="Stage de tout" data-tip="Stage de tout" onClick={handleStageAll}>
                <Icon name={IconName.Plus} />
              </button>
            </GitGroupHeader>
            {renderRows(GitRowGroup.Unstaged)}
            {!collapsedGroups.has(GitRowGroup.Unstaged) && hiddenNote(state.unstaged.length, state.unstagedTotal)}
          </>
        )}
      </div>
      {footer}
      <GitCommitBox state={state} busy={busy} />
    </div>
  )
}
