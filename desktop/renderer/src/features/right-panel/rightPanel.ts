import { focusActivePane, focusFileRow, focusFileTree } from '../explorer/fileExplorerActions'
import { GitDiffSource, type GitFileChange, type GitState } from '../../bridge/gitMessages'
import { focusGitPanel, requestGraphFocus } from '../git/gitFocus'
import { absolutePath } from '../git/gitLabels'
import { showChange } from '../git/gitRequests'
import { activePane, RightPanelView } from '../../model/session'
import { isWithinFolder, sameFolder, withoutTrailingSeparators } from '../../model/paths'
import { useExplorerStore } from '../explorer/explorerStore'
import { useGitStore } from '../git/gitStore'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { currentTab } from '../../stores/sessionSelectors'

const PANEL_SELECTOR = '[data-right-panel], [data-git-graph]'
const NOTE_SELECTOR = '[data-workspace-note]'
const SLASH = '/'

const focusGit = (): void => (useGitStore.getState().graphOpen ? requestGraphFocus() : focusGitPanel())

const focusNotes = (): void => document.querySelector<HTMLTextAreaElement>(NOTE_SELECTOR)?.focus()

const focusView = (view: RightPanelView): void => {
  if (view === RightPanelView.Git) {
    focusGit()
  } else if (view === RightPanelView.Notes) {
    focusNotes()
  } else {
    focusFileTree()
  }
}

const focusIsInPanel = (): boolean => Boolean(document.activeElement?.closest(PANEL_SELECTOR))

export const togglePanelView = (view: RightPanelView, focusPanel: boolean): void => {
  const leaving = focusIsInPanel()
  if (view === RightPanelView.Git) {
    useGitStore.getState().setGraphOpen(true)
  }
  const opened = useSessionStore.getState().togglePanelView(view)
  if (opened && focusPanel) {
    requestAnimationFrame(() => focusView(view))
  } else if (!opened && (leaving || focusPanel)) {
    focusActivePane()
  }
}

export const toggleRightPanel = (): void => {
  const leaving = focusIsInPanel()
  useGitStore.getState().setGraphOpen(true)
  if (!useSessionStore.getState().toggleExplorer() && leaving) {
    focusActivePane()
  }
}

export const showPanelView = (view: RightPanelView, focusPanel = true): void => {
  if (view === RightPanelView.Git) {
    useGitStore.getState().setGraphOpen(true)
  }
  useSessionStore.getState().setPanelView(view)
  if (focusPanel) {
    requestAnimationFrame(() => focusView(view))
  }
}

export const openPanelView = (view: RightPanelView, focusPanel = true): void => {
  const tab = currentTab()
  if (tab && !tab.explorer) {
    useSessionStore.getState().toggleExplorer()
  }
  showPanelView(view, focusPanel)
}

const REVEAL_TIMEOUT_MS = 2000
const CHANGE_TIMEOUT_MS = 3000

const FILE_TREE_SELECTOR = '[data-file-tree]'
const stopNothing = (): void => undefined
let revealGeneration = 0
let stopReveal = stopNothing
let stopChangeSearch = stopNothing

type StoreSubscription = (listener: () => void) => () => void

const watchUntil = (subscribe: StoreSubscription, attempt: () => boolean, timeoutMs: number, onTimeout?: () => void): (() => void) => {
  if (attempt()) {
    return stopNothing
  }
  let unsubscribe = stopNothing
  const timer = setTimeout(() => {
    unsubscribe()
    onTimeout?.()
  }, timeoutMs)
  const stop = (): void => {
    unsubscribe()
    clearTimeout(timer)
  }
  unsubscribe = subscribe(() => {
    if (attempt()) {
      stop()
    }
  })
  return stop
}

const afterFileTreeRender: StoreSubscription = (listener) => useExplorerStore.subscribe(() => requestAnimationFrame(listener))

const focusIsFree = (): boolean => document.activeElement === document.body || Boolean(document.activeElement?.closest(FILE_TREE_SELECTOR))

const focusRevealedRow = (path: string): void => {
  stopReveal()
  revealGeneration += 1
  const generation = revealGeneration
  const attempt = (): boolean => generation !== revealGeneration || !focusIsFree() || focusFileRow(path)
  requestAnimationFrame(() => {
    if (generation === revealGeneration) {
      stopReveal = watchUntil(afterFileTreeRender, attempt, REVEAL_TIMEOUT_MS)
    }
  })
}

export const revealInFileTree = (path: string): boolean => {
  const tab = currentTab()
  if (!tab) {
    return false
  }
  const root = withoutTrailingSeparators(activePane(tab).path)
  const target = withoutTrailingSeparators(path)
  if (!isWithinFolder(target, root) || sameFolder(target, root)) {
    useHostStore.getState().setStatus(`Fichier hors du dossier affiché par l’arbre des fichiers (${root}) : ${target}`)
    return false
  }
  const segments = target.slice(root.length + 1).split(SLASH)
  const explorer = useExplorerStore.getState()
  segments.slice(0, -1).reduce((folder, segment) => {
    const next = `${folder}${SLASH}${segment}`
    explorer.setExpanded(next, true)
    return next
  }, root)
  const file = `${root}${SLASH}${segments.join(SLASH)}`
  explorer.select(file)
  openPanelView(RightPanelView.Files)
  focusRevealedRow(file)
  return true
}

const showFoundChange = (path: string, stale: GitState | null): boolean => {
  const { state, displayRoot } = useGitStore.getState()
  const current = state === stale ? null : state
  const root = current ? (displayRoot ?? current.root) : ''
  const find = (changes: GitFileChange[]): GitFileChange | undefined => changes.find((change) => sameFolder(absolutePath(root, change.path), path))
  const unstaged = find(current?.unstaged ?? [])
  const change = unstaged ?? find(current?.staged ?? [])
  if (change) {
    showChange(change, unstaged ? GitDiffSource.Unstaged : GitDiffSource.Staged)
  }
  return change !== undefined
}

const reportMissingChange = (): void => useHostStore.getState().setStatus('Aucune modification Git de ce fichier à afficher.')

export const showFileChanges = (path: string): void => {
  const { path: followed, state } = useGitStore.getState()
  const stale = followed === '' ? state : null
  showPanelView(RightPanelView.Git)
  stopChangeSearch()
  stopChangeSearch = watchUntil(useGitStore.subscribe, () => showFoundChange(path, stale), CHANGE_TIMEOUT_MS, reportMissingChange)
}

export const openWorkspaceNotes = (workspaceId: string): void => {
  useSessionStore.getState().selectWorkspace(workspaceId)
  openPanelView(RightPanelView.Notes)
}

export const hideGitGraph = (): void => {
  useGitStore.getState().setGraphOpen(false)
  focusActivePane()
}
