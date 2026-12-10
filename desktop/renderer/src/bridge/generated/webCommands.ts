interface ClosedTabModel {
  workspaceId: string
  workspaceName: string
  index: number
  tab: TabModel
  workspaceNote?: string
  workspaceGroup?: WorkspaceGroupModel
}

export interface GeneratedBridgeCommand {
  type: string
  id?: string | null
  error?: string | null
  pane?: string | null
  data?: string | null
  shell?: string | null
  cwd?: string | null
  query?: string | null
  path?: string | null
  target?: string | null
  url?: string | null
  href?: string | null
  title?: string | null
  body?: string | null
  name?: string | null
  kind?: string | null
  parent?: string | null
  file?: string | null
  oldFile?: string | null
  message?: string | null
  level?: string | null
  commit?: string | null
  reference?: string | null
  newName?: string | null
  mode?: string | null
  scope?: string | null
  source?: string | null
  repository?: string | null
  project?: string | null
  branch?: string | null
  base?: string | null
  folder?: string | null
  command?: string | null
  claudePrompt?: string | null
  fingerprint?: string | null
  content?: string | null
  color?: string | null
  colorScheme?: string | null
  version?: string | null
  panes?: string[] | null
  keep?: string[] | null
  paths?: string[] | null
  files?: string[] | null
  branches?: string[] | null
  remoteBranches?: string[] | null
  tags?: string[] | null
  stashes?: string[] | null
  selection?: GitHunkSelectionModel[] | null
  mergeRequest?: MergeRequestInputModel | null
  original?: MergeRequestInputModel | null
  cols?: number | null
  rows?: number | null
  line?: number | null
  column?: number | null
  alternative?: string | null
  alternativeLine?: number | null
  alternativeColumn?: number | null
  chars?: number | null
  count?: number | null
  fontSize?: number | null
  index?: number | null
  request?: number | null
  number?: number | null
  amend?: boolean | null
  push?: boolean | null
  close?: boolean | null
  force?: boolean | null
  pop?: boolean | null
  checkout?: boolean | null
  untracked?: boolean | null
  confirmed?: boolean | null
  rememberFolder?: boolean | null
  install?: boolean | null
  claude?: boolean | null
  database?: boolean | null
  remember?: boolean | null
  keepBranch?: boolean | null
  dropDatabase?: boolean | null
  active?: boolean | null
  caseSensitive?: boolean | null
  wholeWord?: boolean | null
  regex?: boolean | null
  settings?: any | null
  notifications?: any | null
  result?: any | null
}

export interface GeneratedBrowserCommand {
  type: string
  id?: number | null
  kind?: string | null
  pane?: string | null
  url?: string | null
  title?: string | null
  viewport?: string | null
  level?: string | null
  method?: string | null
  ref?: string | null
  text?: string | null
  option?: string | null
  chord?: string | null
  expression?: string | null
  clear?: boolean | null
  isolated?: boolean | null
  submit?: boolean | null
  gone?: boolean | null
  timeoutMs?: number | null
  error?: string | null
  params?: any | null
  result?: any | null
  x?: number | null
  y?: number | null
  width?: number | null
  height?: number | null
  status?: number | null
  visible?: boolean | null
  success?: boolean | null
  canGoBack?: boolean | null
  canGoForward?: boolean | null
  sinceLoad?: boolean | null
  failedOnly?: boolean | null
  fullPage?: boolean | null
  limit?: number | null
  request?: number | null
}

export interface GeneratedSessionSaveCommand {
  session?: SessionModel | null
}

export interface GeneratedTextSaveCommand {
  text?: Record<string, string> | null
  keep?: string[] | null
}

interface GitGraphLayoutModel {
  referencesWidth: number
  referencesOpen: boolean
  labelsWidth: number
  graphWidth: number
  authorWidth: number
  dateWidth: number
  authorShown: boolean
  dateShown: boolean
}

interface GitHunkSelectionModel {
  hunk: number
  lines: number[]
}

interface MergeRequestInputModel {
  sourceBranch: string
  targetBranch: string
  title: string
  description: string
  reviewers: string[]
  assignee?: string
  labels: string[]
  draft: boolean
}

interface PaneModel {
  id: string
  path: string
  shell: string
  owner?: string
  kind?: string
  url?: string
  viewport?: string
}

interface SessionModel {
  version: number
  workspaces: WorkspaceModel[]
  groups: WorkspaceGroupModel[]
  active: string
  sidebar: number
  sidebarCollapsed: boolean
  explorerWidth: number
  gitGraph?: GitGraphLayoutModel
  closed: ClosedTabModel[]
  favorites: string[]
}

interface SplitNodeModel {
  pane?: PaneModel
  axis?: string
  ratio?: number
  a?: SplitNodeModel
  b?: SplitNodeModel
}

interface TabModel {
  id: string
  name: string
  manual: boolean
  active: string
  explorer: boolean
  panel?: string
  owner?: string
  color?: string
  tree: SplitNodeModel
}

interface WorkspaceGroupModel {
  id: string
  name: string
  color?: string
  collapsed?: boolean
}

interface WorkspaceModel {
  id: string
  name: string
  tabs: TabModel[]
  active: string
  expanded?: boolean
  note?: string
  color?: string
  group?: string
}
