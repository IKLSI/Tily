import { BrowserViewport, pageName, PaneKind } from './browser'

export enum SplitAxis {
  Horizontal = 'x',
  Vertical = 'y',
}

export interface Pane {
  id: string
  path: string
  shell: string
  owner?: string
  kind?: PaneKind
  url?: string
  viewport?: BrowserViewport
}

export interface SplitLeaf {
  pane: Pane
}

interface SplitBranch {
  axis: SplitAxis
  ratio: number
  a: SplitNode
  b: SplitNode
}

export type SplitNode = SplitLeaf | SplitBranch

export enum SplitSide {
  A = 'a',
  B = 'b',
}

export type SplitPath = SplitSide[]

export enum PaneEdge {
  Left = 'left',
  Right = 'right',
  Top = 'top',
  Bottom = 'bottom',
}

export const SPLIT_DEPTH_MAX = 30

export enum RightPanelView {
  Files = 'files',
  Git = 'git',
  Notes = 'notes',
}

export interface Tab {
  id: string
  name: string
  manual: boolean
  active: string
  tree: SplitNode
  explorer?: boolean
  panel?: RightPanelView
  owner?: string
  color?: string
}

export interface Workspace {
  id: string
  name: string
  tabs: Tab[]
  active: string
  expanded?: boolean
  note?: string
  color?: string
  group?: string
}

export interface WorkspaceGroup {
  id: string
  name: string
  color?: string
  collapsed?: boolean
}

export interface ClosedTab {
  workspaceId: string
  workspaceName: string
  index: number
  tab: Tab
  workspaceNote?: string
  workspaceGroup?: WorkspaceGroup
}

export interface GitGraphLayout {
  referencesWidth: number
  referencesOpen: boolean
  labelsWidth: number
  graphWidth: number
  authorWidth: number
  dateWidth: number
  authorShown: boolean
  dateShown: boolean
}

export interface Session {
  version: number
  workspaces: Workspace[]
  groups: WorkspaceGroup[]
  active: string
  sidebar: number
  sidebarCollapsed: boolean
  explorerWidth: number
  gitGraph: GitGraphLayout
  closed: ClosedTab[]
  favorites: string[]
}

export const SIDEBAR_MIN = 220
export const SIDEBAR_MAX = 450
export const SIDEBAR_DEFAULT = 292
export const EXPLORER_MIN = 200
export const EXPLORER_MAX = 600
export const EXPLORER_DEFAULT = 280
export const GIT_REFERENCES_MIN = 160
export const GIT_REFERENCES_MAX = 420
export const GIT_COLUMN_MIN = 48
export const GIT_COLUMN_MAX = 480
export const DEFAULT_GIT_GRAPH: GitGraphLayout = {
  referencesWidth: 200,
  referencesOpen: true,
  labelsWidth: 140,
  graphWidth: 100,
  authorWidth: 130,
  dateWidth: 120,
  authorShown: true,
  dateShown: true,
}
const SESSION_VERSION = 2
export const emptySession = (): Session => ({
  version: SESSION_VERSION,
  workspaces: [],
  groups: [],
  active: '',
  sidebar: SIDEBAR_DEFAULT,
  sidebarCollapsed: true,
  explorerWidth: EXPLORER_DEFAULT,
  gitGraph: DEFAULT_GIT_GRAPH,
  closed: [],
  favorites: [],
})
export const DEFAULT_SHELL = 'zsh'
export const CLOSED_TABS_MAX = 5
export const FAVORITES_MAX = 50
export const NOTE_MAX_CHARS = 100_000
export const GROUP_NAME_MAX_CHARS = 200
export const MAX_GROUPS = 200
const NOTE_PREVIEW_CHARS = 80
const LOCATION_SEPARATOR = ' › '
export const SPLIT_RATIO_MIN = 0.15
export const SPLIT_RATIO_MAX = 0.85
export const SPLIT_RATIO_DEFAULT = 0.5

export const clampWidth = (width: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(width)))

export const clampGitGraph = (layout: GitGraphLayout): GitGraphLayout => ({
  ...layout,
  referencesWidth: clampWidth(layout.referencesWidth, GIT_REFERENCES_MIN, GIT_REFERENCES_MAX),
  labelsWidth: clampWidth(layout.labelsWidth, GIT_COLUMN_MIN, GIT_COLUMN_MAX),
  graphWidth: clampWidth(layout.graphWidth, GIT_COLUMN_MIN, GIT_COLUMN_MAX),
  authorWidth: clampWidth(layout.authorWidth, GIT_COLUMN_MIN, GIT_COLUMN_MAX),
  dateWidth: clampWidth(layout.dateWidth, GIT_COLUMN_MIN, GIT_COLUMN_MAX),
})

export const notePreview = (note: string | undefined): string => {
  const line = (note ?? '').split(/\r?\n/).map((candidate) => candidate.trim()).find((candidate) => candidate.length > 0) ?? ''
  return line.length > NOTE_PREVIEW_CHARS ? `${line.slice(0, NOTE_PREVIEW_CHARS - 1)}…` : line
}

export const distinctWorkspaceName = (workspaces: Workspace[], workspace: Workspace): string =>
  workspaces.some((other) => other !== workspace && other.name === workspace.name) ? `${workspace.name} (workspace ${workspaces.indexOf(workspace) + 1})` : workspace.name

export const distinctTabName = (workspace: Workspace, tab: Tab): string =>
  workspace.tabs.some((other) => other !== tab && other.name === tab.name) ? `${tab.name} (onglet ${workspace.tabs.indexOf(tab) + 1})` : tab.name

export const mergedNote = (note: string | undefined, movedFrom: string, moved: string): string =>
  (note ? `${note}\n\n${movedFrom} :\n${moved}` : moved).slice(0, NOTE_MAX_CHARS)

export const isLeaf = (node: SplitNode): node is SplitLeaf => 'pane' in node

export const newId = (): string => crypto.randomUUID().replace(/-/g, '')

export const folderName = (path: string): string => {
  const trimmed = path.replace(/\/+$/, '')
  const segment = trimmed.split('/').pop()
  return segment && segment.length > 0 ? segment : trimmed
}

export const paneLocation = (workspaceName: string, tabName: string, path: string): string =>
  [workspaceName, tabName, folderName(path)].filter((segment, index, segments) => segment !== segments[index - 1]).join(LOCATION_SEPARATOR)

export const createPane = (path: string, shell: string): Pane => ({ id: newId(), path, shell })

export const isBrowserPane = (pane: Pane): boolean => pane.kind === PaneKind.Browser

export const createBrowserPane = (path: string, shell: string, url: string, viewport = BrowserViewport.Desktop): Pane => ({ ...createPane(path, shell), kind: PaneKind.Browser, url, viewport })

export const paneName = (pane: Pane): string => (isBrowserPane(pane) ? pageName(pane.url) : folderName(pane.path) || pane.shell)

export const tabNameFor = (tab: Tab, paneId: string, path: string): string => (!tab.manual && tab.active === paneId ? folderName(path) || tab.name : tab.name)

export const tabOfPane = (pane: Pane): Tab => ({ id: newId(), name: paneName(pane), manual: false, active: pane.id, tree: { pane } })

export const createTab = (path: string, shell: string): Tab => tabOfPane(createPane(path, shell))

const workspaceWith = (name: string, tab: Tab): Workspace => ({ id: newId(), name, tabs: [tab], active: tab.id, expanded: true })

export const createWorkspace = (name: string, path: string, shell: string): Workspace => workspaceWith(name, createTab(path, shell))

export const createOwnedPane = (path: string, shell: string, owner: string): Pane => ({ ...createPane(path, shell), owner })

export const createOwnedBrowserPane = (path: string, shell: string, url: string, viewport: BrowserViewport, owner: string): Pane => ({ ...createBrowserPane(path, shell, url, viewport), owner })

export const createOwnedTab = (path: string, shell: string, owner: string): Tab => ({ ...tabOfPane(createOwnedPane(path, shell, owner)), owner })

export const createOwnedWorkspace = (name: string, path: string, shell: string, owner: string): Workspace => workspaceWith(name, createOwnedTab(path, shell, owner))

export const nextWorkspaceName = (session: Pick<Session, 'workspaces'> | null): string => `Workspace ${(session?.workspaces.length ?? 0) + 1}`

export const panesOf = (node: SplitNode): Pane[] => (isLeaf(node) ? [node.pane] : [...panesOf(node.a), ...panesOf(node.b)])

export const firstPane = (node: SplitNode): Pane => (isLeaf(node) ? node.pane : firstPane(node.a))

export const containsPane = (node: SplitNode, paneId: string): boolean => (isLeaf(node) ? node.pane.id === paneId : containsPane(node.a, paneId) || containsPane(node.b, paneId))

const findPaneIn = (node: SplitNode, paneId: string): Pane | undefined => {
  if (isLeaf(node)) {
    return node.pane.id === paneId ? node.pane : undefined
  }
  return findPaneIn(node.a, paneId) ?? findPaneIn(node.b, paneId)
}

const renewPaneIds = (node: SplitNode, paneIds: Record<string, string>): SplitNode => {
  if (isLeaf(node)) {
    const id = newId()
    paneIds[node.pane.id] = id
    return { pane: { ...node.pane, id } }
  }
  return { ...node, a: renewPaneIds(node.a, paneIds), b: renewPaneIds(node.b, paneIds) }
}

const disownNode = (node: SplitNode): SplitNode => {
  if (isLeaf(node)) {
    const { owner: _owner, ...pane } = node.pane
    return { pane }
  }
  return { ...node, a: disownNode(node.a), b: disownNode(node.b) }
}

export const disownTab = (tab: Tab): Tab => {
  const { owner: _owner, ...rest } = tab
  return { ...rest, tree: disownNode(tab.tree) }
}

export const cloneTabWithNewIds = (tab: Tab): { tab: Tab; paneIds: Record<string, string> } => {
  const paneIds: Record<string, string> = {}
  const tree = renewPaneIds(tab.tree, paneIds)
  return { tab: { ...tab, id: newId(), tree, active: paneIds[tab.active] ?? firstPane(tree).id }, paneIds }
}

export const isManuallyNamed = (session: Session | null, tabId: string): boolean => (session ? findTab(session, tabId)?.manual ?? false : false)

export const findWorkspace = (session: Session, workspaceId: string): Workspace | undefined =>
  session.workspaces.find((workspace) => workspace.id === workspaceId)

export const activeWorkspace = (session: Session): Workspace | undefined =>
  findWorkspace(session, session.active) ?? session.workspaces[0]

const requireTab = (workspace: Workspace, tab: Tab | undefined): Tab => {
  if (!tab) {
    throw new Error(`Le workspace « ${workspace.name} » n’a aucun onglet.`)
  }
  return tab
}

export const tabAt = (workspace: Workspace, index: number): Tab => requireTab(workspace, workspace.tabs[index])

export const activeTab = (workspace: Workspace): Tab =>
  requireTab(workspace, workspace.tabs.find((tab) => tab.id === workspace.active) ?? workspace.tabs[0])

const countLabel = (count: number, one: string, several: string): string => `${count} ${count === 1 ? one : several}`

export const restoredSessionLabel = (session: Session): string => {
  const tabs = session.workspaces.reduce((total, workspace) => total + workspace.tabs.length, 0)
  return session.workspaces.length === 0 ? '' : ` (${workspaceCountLabel(session.workspaces.length)}, ${countLabel(tabs, 'onglet', 'onglets')})`
}

export const workspaceCountLabel = (count: number): string => countLabel(count, 'workspace', 'workspaces')

export const paneCountLabel = (count: number): string => countLabel(count, 'pane', 'panes')

export const activePane = (tab: Tab): Pane => panesOf(tab.tree).find((pane) => pane.id === tab.active) ?? firstPane(tab.tree)

export const findPane = (session: Session, paneId: string): Pane | undefined => allPanes(session).find((pane) => pane.id === paneId)

export const allTabs = (session: Pick<Session, 'workspaces'>): Tab[] => session.workspaces.flatMap((workspace) => workspace.tabs)

export const findTab = (session: Session, tabId: string): Tab | undefined => allTabs(session).find((tab) => tab.id === tabId)

export const findTabOfPane = (session: Session, paneId: string): Tab | undefined => allTabs(session).find((tab) => containsPane(tab.tree, paneId))

export const findWorkspaceOfTab = (session: Pick<Session, 'workspaces'>, tabId: string): Workspace | undefined =>
  session.workspaces.find((workspace) => workspace.tabs.some((tab) => tab.id === tabId))

export interface PaneHolder {
  workspace: Workspace
  tab: Tab
  pane: Pane
}

export const findHolderOfPane = (session: Pick<Session, 'workspaces'>, paneId: string): PaneHolder | undefined => {
  for (const workspace of session.workspaces) {
    for (const tab of workspace.tabs) {
      const pane = findPaneIn(tab.tree, paneId)
      if (pane) {
        return { workspace, tab, pane }
      }
    }
  }
  return undefined
}

export const allPanes = (session: Pick<Session, 'workspaces'>): Pane[] =>
  session.workspaces.flatMap((workspace) => workspace.tabs.flatMap((tab) => panesOf(tab.tree)))
