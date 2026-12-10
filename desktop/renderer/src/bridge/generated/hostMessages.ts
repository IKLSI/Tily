interface AccentPresetModel {
  name: string
  color: string
}

interface ActivityStateMessage {
  type: 'activity.state'
  panes: PaneUsageModel[]
  host: ProcessUsageModel[]
}

interface AgentJoinMessage {
  type: 'agent.join'
  pane: string
}

interface AgentStatesMessage {
  type: 'agent.states'
  panes: PaneAgentModel[]
}

interface AgentsDescriptionModel {
  script: string
  stateDirectory: string
  settingsFile: string
  hooksInstalled: boolean
  codexHooksFile: string
  codexHooksInstalled: boolean
}

interface AppClosingMessage {
  type: 'app.closing'
  activity: PaneActivityModel[]
}

interface AppHelloMessage {
  type: 'app.hello'
  version: string
  session: SessionModel
  shells: ShellProfileModel[]
  home: string
  text: Record<string, string>
  persistence: PersistenceSettingsModel
  appearance: AppearanceSettingsModel
  theme: AppearanceHelloModel
  shortcuts: ShortcutSettingsModel
}

interface AppearanceChangedMessage {
  type: 'appearance.changed'
  fontSize: number
}

interface AppearanceHelloModel {
  state: any
  accentPresets: AccentPresetModel[]
}

interface AppearanceProjectsResolvedMessage {
  type: 'appearance.projectsResolved'
  projects: any
}

interface AppearanceSettingsModel {
  fontSize: number
  fontFamily: string
  accent?: string
  colorScheme: string
  projectColors: Record<string, string>
}

interface AppearanceThemeMessage {
  type: 'appearance.theme'
  state: any
}

interface AttentionEffectModel {
  enabled: boolean
  effect: string
  color: string
}

interface BranchMergeRequestsModel {
  forge?: ForgeRemoteModel
  items: MergeRequestModel[]
  error?: string
  creatable: boolean
}

interface BranchPublicationModel {
  local: boolean
  published: boolean
  ahead: number
  needsPush: boolean
}

interface BrowserFailedMessage {
  type: 'browser.failed'
  pane: string
  message: string
}

interface BrowserFocusedMessage {
  type: 'browser.focused'
  pane: string
}

interface BrowserKeyMessage {
  type: 'browser.key'
  pane: string
  key: any
}

interface BrowserNewPaneMessage {
  type: 'browser.newPane'
  pane: string
  url: string
}

interface BrowserReplyMessage {
  type: 'browser.reply'
  request: number
  result: any
}

interface BrowserStateMessage {
  type: 'browser.state'
  state: BrowserStateModel
}

interface BrowserStateModel {
  pane: string
  url: string
  title: string
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  errors: number
  viewport: string
}

interface CloneDoneMessage {
  type: 'clone.done'
  request: number
  path: string
  name: string
  install?: string
  claude?: string
}

interface CloneFailedMessage {
  type: 'clone.failed'
  request: number
  message: string
  output?: string
}

interface ClonePlanModel {
  name: string
  folder: string
  path?: string
  pathPreview?: string
  error?: string
}

interface ClonePlannedMessage {
  type: 'clone.planned'
  request: number
  plan: ClonePlanModel
  roots: string[]
}

interface CloneProgressMessage {
  type: 'clone.progress'
  request: number
  message: string
}

interface CloneSuggestedMessage {
  type: 'clone.suggested'
  request: number
  address?: string
}

interface ClosedTabModel {
  workspaceId: string
  workspaceName: string
  index: number
  tab: TabModel
  workspaceNote?: string
  workspaceGroup?: WorkspaceGroupModel
}

interface ContextResultMessage {
  type: 'context.result'
  pane: string
  path: string
  git: GitContextModel
}

interface ErrorMessage {
  type: 'error'
  pane?: string
  message: string
}

interface FileEntryModel {
  name: string
  path: string
  isDirectory: boolean
  preview?: 'markdown' | 'text' | 'image' | 'html'
}

interface FilePreviewModel {
  path: string
  name: string
  kind: 'markdown' | 'text' | 'image' | 'html'
  language?: string
  content: string
  truncated: boolean
  baseUrl: string
  error?: string
  url?: string
  version?: string
}

interface FilesCreatedMessage {
  type: 'files.created'
  path: string
}

interface FilesDeletedMessage {
  type: 'files.deleted'
  path: string
}

interface FilesGitMarksMessage {
  type: 'files.gitMarks'
  root?: string
  marks: any
}

interface FilesGrepResultMessage {
  type: 'files.grepResult'
  request: number
  path: string
  root: string
  matches: ProjectMatchModel[]
  truncated: boolean
  error?: string
}

interface FilesListedMessage {
  type: 'files.listed'
  path: string
  entries: FileEntryModel[]
  total: number
  error?: string
}

interface FilesRenamedMessage {
  type: 'files.renamed'
  path: string
  target: string
}

interface FilesSearchedMessage {
  type: 'files.searched'
  path: string
  root: string
  files: string[]
  changed: string[]
  truncated: boolean
  error?: string
}

interface ForgeBranchListedMessage {
  type: 'forge.branchListed'
  path: string
  branch: string
  result: BranchMergeRequestsModel
}

interface ForgeComparedMessage {
  type: 'forge.compared'
  request: number
  path: string
  branch: MergeRequestBranchInfoModel
}

interface ForgeCreatedMessage {
  type: 'forge.created'
  request: number
  path: string
  source?: string
  created: MergeRequestCreatedModel
}

interface ForgeFormLoadedMessage {
  type: 'forge.formLoaded'
  request: number
  path: string
  form: MergeRequestFormDataModel
}

interface ForgeLabelModel {
  name: string
  color: string
  description: string
}

interface ForgeListedMessage {
  type: 'forge.listed'
  request: number
  path: string
  list: MergeRequestListModel
}

interface ForgeRemoteModel {
  kind: 'github' | 'gitlab'
  host: string
  project: string
  webUrl: string
}

interface ForgeUpdatedMessage {
  type: 'forge.updated'
  request: number
  path: string
  source?: string
  updated: MergeRequestUpdatedModel
}

interface ForgeUserModel {
  login: string
  name: string
}

interface GitAutoFetchEndedMessage {
  type: 'git.autoFetchEnded'
  path: string
}

interface GitAutoFetchStartedMessage {
  type: 'git.autoFetchStarted'
  path: string
}

interface GitChangedMessage {
  type: 'git.changed'
  path: string
}

interface GitCommitModel {
  sha: string
  parents: string[]
  author: string
  email: string
  date: number
  subject: string
  refs: GitRefLabelModel[]
  graph: GitGraphRowModel
  stash: boolean
  pushable: boolean
}

interface GitContextModel {
  isRepository: boolean
  branch?: string
  detachedHead: boolean
  worktreeRoot?: string
}

interface GitDoneMessage {
  type: 'git.done'
  operation: string
  message: string
  warning: boolean
  output?: string
}

interface GitFailedMessage {
  type: 'git.failed'
  operation: string
  message: string
  output?: string
  code?: 'none' | 'notMerged' | 'conflictMarkers' | 'fileChanged'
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

interface GitGraphRowModel {
  lane: number
  color: number
  width: number
  segments: GitGraphSegmentModel[]
}

interface GitGraphSegmentModel {
  from: number
  to: number
  color: number
  kind: 'through' | 'in' | 'out'
  dashed: boolean
}

interface GitHistoryMessage {
  type: 'git.history'
  history: GitHistoryModel
  error?: string
}

interface GitHistoryModel {
  root: string
  scope: 'all' | 'current'
  commits: GitCommitModel[]
  hasMore: boolean
  workingTree: GitGraphRowModel
}

interface GitPushRejectedMessage {
  type: 'git.pushRejected'
  operation: string
  branch: string
  message: string
  output: string
}

interface GitRefLabelModel {
  name: string
  kind: 'head' | 'branch' | 'remote' | 'tag'
  current: boolean
  remotes: string[]
}

interface GitSettingsModel {
  autoFetch: boolean
}

interface GitStateFailedMessage {
  type: 'git.state'
  path: string
  error?: string
}

interface GitStateMessage {
  type: 'git.state'
  path: string
  state: any
  displayRoot: string
}

interface HostBounceMessage {
  type: 'host.bounce'
}

interface HostBrowserMessage {
  type: 'host.browser'
  id: number
  operation: string
  pane: string
  arguments?: any
}

interface HostNotifyMessage {
  type: 'host.notify'
  pane: string
  lines: string[]
  sound?: string
  bounce: boolean
  toast: boolean
}

interface HostPreviewDocumentMessage {
  type: 'host.previewDocument'
  url?: string
}

interface HostQuitMessage {
  type: 'host.quit'
}

interface HostResourceResultMessage {
  type: 'host.resourceResult'
  id: string
  path?: string
  contentType?: string
}

interface McpDescriptionModel {
  configFile: string
  executable: string
  available: boolean
  installed: boolean
  command?: string
  listening: boolean
  error?: string
}

interface McpRequestMessage {
  type: 'mcp.request'
  id: string
  tool: string
  pane?: string
  arguments?: any
}

interface MergeRequestBranchInfoModel {
  source: string
  target: string
  publication: BranchPublicationModel
  commits: number
  title: string
  description: string
  existing: MergeRequestModel[]
  error?: string
}

interface MergeRequestCreatedModel {
  number: number
  reference: string
  url: string
  warnings: string[]
  kind: 'github' | 'gitlab'
}

interface MergeRequestEditModel {
  number: number
  reference: string
  url: string
  input: MergeRequestInputModel
  assignees: ForgeUserModel[]
}

interface MergeRequestFormDataModel {
  forge: ForgeRemoteModel
  root: string
  currentUser?: string
  members: ForgeUserModel[]
  labels: ForgeLabelModel[]
  sourceBranches: string[]
  targetBranches: string[]
  defaultTarget: string
  branch: MergeRequestBranchInfoModel
  warnings: string[]
  edit?: MergeRequestEditModel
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

interface MergeRequestListModel {
  forge: ForgeRemoteModel
  items: MergeRequestModel[]
  truncated: boolean
  currentUser?: string
}

interface MergeRequestModel {
  number: number
  reference: string
  title: string
  state: 'open' | 'merged' | 'closed'
  draft: boolean
  review: 'none' | 'approved' | 'changesRequested' | 'reviewRequired'
  author: ForgeUserModel
  assignees: ForgeUserModel[]
  reviewers: ForgeUserModel[]
  labels: string[]
  sourceBranch: string
  targetBranch: string
  url: string
  createdAt: string
  updatedAt: string
}

interface MergeRequestUpdatedModel {
  number: number
  reference: string
  closed: boolean
  warnings: string[]
  kind: 'github' | 'gitlab'
}

interface NotificationSettingsModel {
  systemNotification: boolean
  sound: string
  dockBounce: boolean
  notifyDone: boolean
  doneSound: string
  doneEffect: AttentionEffectModel
  waitingEffect: AttentionEffectModel
  usesFile: boolean
}

interface PaneActivityModel {
  paneId: string
  processes: string[]
}

interface PaneAgentModel {
  paneId: string
  agent: string
  state: 'working' | 'waiting' | 'done' | 'error' | 'unknown'
  message?: string
  detail?: string
  interrupted: boolean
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

interface PaneUsageModel {
  paneId: string
  processes: ProcessUsageModel[]
}

interface PersistenceSettingsModel {
  textIntervalSeconds: number
  linesPerPane: number
  maxTextMebibytes: number
}

interface PreviewLoadedMessage {
  type: 'preview.loaded'
  preview: FilePreviewModel
  anchor?: string
  reload: boolean
}

interface PreviewRequestedMessage {
  type: 'preview.requested'
  pane: string
  path: string
}

interface PreviewSaveFailedMessage {
  type: 'preview.saveFailed'
  preview: FilePreviewModel
  message: string
}

interface PreviewSavedMessage {
  type: 'preview.saved'
  preview: FilePreviewModel
}

interface ProcessUsageModel {
  id: number
  name: string
  depth: number
  category: string
  cpu: number
  ram: number
}

interface ProjectMatchModel {
  path: string
  line: number
  column: number
  text: string
}

interface ProjectModel {
  name: string
  path: string
  worktree: boolean
}

interface ProjectsListedMessage {
  type: 'projects.listed'
  root: string
  projects: ProjectModel[]
  error?: string
}

interface ReleaseHistoryModel {
  version: string
  publishedAt?: string
  pageUrl: string
  sections: ReleaseNoteSectionModel[]
}

interface ReleaseNoteSectionModel {
  title?: string
  notes: string[]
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

interface SessionSaveFailedMessage {
  type: 'session.saveFailed'
}

interface SettingsImportedMessage {
  type: 'settings.imported'
  settings: SettingsModel
  path: string
  warnings: string[]
}

interface SettingsModel {
  shells: Record<string, string>
  editor: string
  persistence: PersistenceSettingsModel
  projectsRoot: string
  notifications: NotificationSettingsModel
  worktrees: WorktreeSettingsModel
  worktreeFolders: WorktreeProjectFolderModel[]
  git: GitSettingsModel
  updates: UpdateSettingsModel
  appearance: AppearanceSettingsModel
  shortcuts: ShortcutSettingsModel
  terminal: TerminalSettingsModel
}

interface SettingsResultMessage {
  type: 'settings.result'
  settings: SettingsModel
  shellSettings: ShellSettingModel[]
  files: Record<string, string>
  warnings: string[]
  shells: ShellProfileModel[]
  persistence: PersistenceSettingsModel
  agents: AgentsDescriptionModel
  mcp: McpDescriptionModel
  shortcutDefaults: ShortcutSettingsModel
  saved: boolean
}

interface ShellProfileModel {
  id: string
  name: string
  executable: string
  arguments: string
  available: boolean
}

interface ShellSettingModel {
  id: string
  name: string
  defaultExecutable: string
  configured: string
  available: boolean
}

interface ShortcutBindingModel {
  direct?: string
  leader?: string
}

interface ShortcutSettingsModel {
  leader?: string
  leaderTimeoutSeconds?: number
  bindings?: Record<string, ShortcutBindingModel>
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

interface TerminalActivityResultMessage {
  type: 'terminal.activityResult'
  request: number
  panes: PaneActivityModel[]
}

interface TerminalCwdMessage {
  type: 'terminal.cwd'
  pane: string
  path: string
}

interface TerminalDevServerMessage {
  type: 'terminal.devServer'
  pane: string
  url: string
}

interface TerminalDroppedMessage {
  type: 'terminal.dropped'
  pane: string
  text: string
}

interface TerminalExitMessage {
  type: 'terminal.exit'
  pane: string
  code: number
}

interface TerminalPathMissingMessage {
  type: 'terminal.pathMissing'
  pane: string
  path: string
  fallback: string
}

interface TerminalSettingsModel {
  nonPersistentBuildServers: boolean
}

interface UpdateHistoryFailedMessage {
  type: 'update.history'
  error: string
}

interface UpdateHistoryMessage {
  type: 'update.history'
  releases: ReleaseHistoryModel[]
}

interface UpdateReleaseSummaryModel {
  version: string
  name: string
  notes: string[]
  url: string
  publishedAt?: string
  size: number
  releases: ReleaseHistoryModel[]
}

interface UpdateRestartMessage {
  type: 'update.restart'
}

interface UpdateSettingsModel {
  autoCheck: boolean
  autoInstall: boolean
}

interface UpdateStateMessage {
  type: 'update.state'
  current: string
  status: string
  release?: UpdateReleaseSummaryModel
  received: number
  total: number
  error?: string
  checkedAt?: string
  blocked?: string
  releasesPage: string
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

interface WorktreeModel {
  path: string
  branch?: string
  head?: string
  isMain: boolean
  isDetached: boolean
  locked: boolean
  prunable: boolean
}

interface WorktreePlanModel {
  repository: string
  project: string
  path?: string
  localBranch?: string
  defaultBase?: string
  localBranches: string[]
  remoteBranches: string[]
  error?: string
  configuredBase?: string
  folder?: string
  defaultFolder?: string
  pathPreview?: string
}

interface WorktreeProjectFolderModel {
  project: string
  folder: string
}

interface WorktreeSettingsModel {
  folder: string
  defaultBase: string
}

interface WorktreesCreatedMessage {
  type: 'worktrees.created'
  request: number
  path: string
  name: string
  branch: string
  install?: string
  claude?: string
}

interface WorktreesDoneMessage {
  type: 'worktrees.done'
  request: number
  operation: string
  message: string
  warnings: string[]
}

interface WorktreesFailedMessage {
  type: 'worktrees.failed'
  request: number
  operation: string
  step: string
  message: string
  output?: string
}

interface WorktreesListedMessage {
  type: 'worktrees.listed'
  request: number
  root: string
  worktrees: WorktreeModel[]
}

interface WorktreesPlannedMessage {
  type: 'worktrees.planned'
  request: number
  plan: WorktreePlanModel
}

export type GeneratedHostMessage =
  | ActivityStateMessage
  | AgentJoinMessage
  | AgentStatesMessage
  | AppClosingMessage
  | AppHelloMessage
  | AppearanceChangedMessage
  | AppearanceProjectsResolvedMessage
  | AppearanceThemeMessage
  | BrowserFailedMessage
  | BrowserFocusedMessage
  | BrowserKeyMessage
  | BrowserNewPaneMessage
  | BrowserReplyMessage
  | BrowserStateMessage
  | CloneDoneMessage
  | CloneFailedMessage
  | ClonePlannedMessage
  | CloneProgressMessage
  | CloneSuggestedMessage
  | ContextResultMessage
  | ErrorMessage
  | FilesCreatedMessage
  | FilesDeletedMessage
  | FilesGitMarksMessage
  | FilesGrepResultMessage
  | FilesListedMessage
  | FilesRenamedMessage
  | FilesSearchedMessage
  | ForgeBranchListedMessage
  | ForgeComparedMessage
  | ForgeCreatedMessage
  | ForgeFormLoadedMessage
  | ForgeListedMessage
  | ForgeUpdatedMessage
  | GitAutoFetchEndedMessage
  | GitAutoFetchStartedMessage
  | GitChangedMessage
  | GitDoneMessage
  | GitFailedMessage
  | GitHistoryMessage
  | GitPushRejectedMessage
  | GitStateFailedMessage
  | GitStateMessage
  | HostBounceMessage
  | HostBrowserMessage
  | HostNotifyMessage
  | HostPreviewDocumentMessage
  | HostQuitMessage
  | HostResourceResultMessage
  | McpRequestMessage
  | PreviewLoadedMessage
  | PreviewRequestedMessage
  | PreviewSaveFailedMessage
  | PreviewSavedMessage
  | ProjectsListedMessage
  | SessionSaveFailedMessage
  | SettingsImportedMessage
  | SettingsResultMessage
  | TerminalActivityResultMessage
  | TerminalCwdMessage
  | TerminalDevServerMessage
  | TerminalDroppedMessage
  | TerminalExitMessage
  | TerminalPathMissingMessage
  | UpdateHistoryFailedMessage
  | UpdateHistoryMessage
  | UpdateRestartMessage
  | UpdateStateMessage
  | WorktreesCreatedMessage
  | WorktreesDoneMessage
  | WorktreesFailedMessage
  | WorktreesListedMessage
  | WorktreesPlannedMessage
