import type { Session } from '../model/session'
import type { ActivityHostMessage, ActivityWebMessage } from './activityMessages'
import type { AppearanceCatalog, AppearanceHostMessage, AppearanceWebMessage, ColorScheme } from './appearanceMessages'
import type { BrowserHostMessage, BrowserWebMessage } from './browserMessages'
import type { ForgeHostMessage, ForgeWebMessage } from './forgeMessages'
import type { GitChangeKind, GitHostMessage, GitSettings, GitWebMessage } from './gitMessages'
import type { McpHostMessage, McpServerInfo, McpWebMessage } from './mcpMessages'
import type { PreviewHostMessage, PreviewKind, PreviewWebMessage } from './previewMessages'
import type { WindowHostMessage, WindowWebMessage } from './windowMessages'
import type { UpdateHostMessage, UpdateSettings, UpdateWebMessage } from './updateMessages'
import type { CloneHostMessage, CloneWebMessage } from './cloneMessages'
import type { WorktreeHostMessage, WorktreeProjectFolder, WorktreeSettings, WorktreeSources, WorktreeWebMessage } from './worktreeMessages'

export interface ShellProfile {
  id: string
  name: string
  executable: string
  arguments: string
  available: boolean
}

export enum PickTarget {
  File = 'file',
  Folder = 'folder',
  Sound = 'sound',
}

export interface PickedPath {
  field: string
  path: string
}

export enum OpenTarget {
  Editor = 'editor',
  Explorer = 'explorer',
}

export enum EntryKind {
  File = 'file',
  Folder = 'folder',
}

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  preview?: PreviewKind
}

export interface ProjectMatch {
  path: string
  line: number
  column: number
  text: string
}

export interface GitPathMark {
  path: string
  kind: GitChangeKind
  conflicted: boolean
}

export interface GitContext {
  isRepository: boolean
  branch?: string | null
  detachedHead: boolean
  worktreeRoot?: string
}

export enum TerminalFont {
  Menlo = 'Menlo',
  Monaco = 'Monaco',
  CourierNew = 'Courier New',
  CaskaydiaCove = 'CaskaydiaCove Nerd Font',
  MesloLGS = 'MesloLGS Nerd Font',
  Hack = 'Hack Nerd Font',
  JetBrainsMono = 'JetBrainsMono Nerd Font',
  FiraCode = 'FiraCode Nerd Font',
}

export interface ShortcutBinding {
  direct: string
  leader: string
}

export interface ShortcutSettings {
  leader: string
  leaderTimeoutSeconds: number
  bindings: Record<string, ShortcutBinding>
}

export interface AppearanceSettings {
  fontSize: number
  fontFamily: TerminalFont
  accent?: string
  colorScheme: ColorScheme
  projectColors: Record<string, string>
}

export interface PersistenceSettings {
  textIntervalSeconds: number
  linesPerPane: number
  maxTextMebibytes: number
}

export enum NotificationSound {
  None = 'none',
  Basso = 'Basso',
  Blow = 'Blow',
  Bottle = 'Bottle',
  Frog = 'Frog',
  Funk = 'Funk',
  Glass = 'Glass',
  Hero = 'Hero',
  Morse = 'Morse',
  Ping = 'Ping',
  Pop = 'Pop',
  Purr = 'Purr',
  Sosumi = 'Sosumi',
  Submarine = 'Submarine',
  Tink = 'Tink',
}

export enum AttentionEffect {
  Pulse = 'pulse',
  Wave = 'wave',
  Banner = 'banner',
  Rays = 'rays',
  Orbit = 'orbit',
  Laser = 'laser',
  Flash = 'flash',
  Glitch = 'glitch',
  Shake = 'shake',
  Confetti = 'confetti',
  Fireworks = 'fireworks',
  Matrix = 'matrix',
  Warp = 'warp',
  Ring = 'ring',
  Pill = 'pill',
}

export interface AttentionEffectSettings {
  enabled: boolean
  effect: AttentionEffect
  color: string
}

export interface NotificationSettings {
  systemNotification: boolean
  sound: NotificationSound | string
  dockBounce: boolean
  notifyDone: boolean
  doneSound: NotificationSound | string
  doneEffect: AttentionEffectSettings
  waitingEffect: AttentionEffectSettings
}

export enum AttentionKind {
  Waiting = 'waiting',
  Done = 'done',
}

export interface Settings {
  shells: Record<string, string>
  editor: string
  persistence: PersistenceSettings
  projectsRoot: string
  notifications: NotificationSettings
  worktrees: WorktreeSettings
  worktreeFolders: WorktreeProjectFolder[]
  git: GitSettings
  updates: UpdateSettings
  appearance: AppearanceSettings
  shortcuts: ShortcutSettings
  terminal: TerminalSettings
}

interface TerminalSettings {
  nonPersistentBuildServers: boolean
}

interface ShellSetting {
  id: string
  name: string
  defaultExecutable: string
  configured: string
  available: boolean
}

export interface ImportedPreferences {
  settings: Settings
  path: string
  warnings: string[]
}

export enum HookAgent {
  Claude = 'claude',
  Codex = 'codex',
}

interface AgentHooksInfo {
  script: string
  stateDirectory: string
  settingsFile: string
  hooksInstalled: boolean
  codexHooksFile: string
  codexHooksInstalled: boolean
}

export interface SettingsSnapshot {
  settings: Settings
  shellSettings: ShellSetting[]
  files: Record<string, string>
  warnings: string[]
  agents: AgentHooksInfo
  mcp: McpServerInfo
  shortcutDefaults: ShortcutSettings
}

export interface Project {
  name: string
  path: string
  worktree: boolean
}

export interface PaneActivity {
  paneId: string
  processes: string[]
}

export enum AgentState {
  Working = 'working',
  Waiting = 'waiting',
  Done = 'done',
  Error = 'error',
  Unknown = 'unknown',
}

export interface PaneAgent {
  paneId: string
  agent: string
  state: AgentState
  message?: string
  detail?: string
  interrupted?: boolean
}

export type HostToWebMessage =
  | { type: 'appearance.changed'; fontSize: number }
  | { type: 'app.hello'; version: string; session: Session; shells: ShellProfile[]; home: string; text: Record<string, string>; persistence: PersistenceSettings; appearance: AppearanceSettings; theme: AppearanceCatalog; shortcuts: ShortcutSettings }
  | { type: 'app.closing'; activity: PaneActivity[] }
  | { type: 'session.saveFailed' }
  | ({ type: 'dialog.picked' } & PickedPath)
  | ({ type: 'settings.result'; shells: ShellProfile[]; persistence: PersistenceSettings; saved: boolean } & SettingsSnapshot)
  | ({ type: 'settings.imported' } & ImportedPreferences)
  | { type: 'terminal.output'; pane: string; data: string }
  | { type: 'terminal.cwd'; pane: string; path: string }
  | { type: 'terminal.devServer'; pane: string; url: string }
  | { type: 'terminal.exit'; pane: string; code: number }
  | { type: 'terminal.dropped'; pane: string; text: string }
  | { type: 'terminal.pathMissing'; pane: string; path: string; fallback: string }
  | { type: 'terminal.activityResult'; request?: number; panes: PaneActivity[] }
  | { type: 'agent.states'; panes: PaneAgent[] }
  | { type: 'agent.join'; pane: string }
  | { type: 'projects.listed'; root: string; projects: Project[]; error?: string }
  | { type: 'projects.repositoriesFound'; request: number; sources: WorktreeSources }
  | { type: 'projects.repositoriesFound'; request: number; error: string }
  | { type: 'context.result'; pane: string; path: string; git: GitContext }
  | { type: 'files.listed'; path: string; entries: FileEntry[]; total: number; error?: string }
  | { type: 'files.created'; path: string }
  | { type: 'files.gitMarks'; root?: string | null; marks: GitPathMark[] }
  | { type: 'files.renamed'; path: string; target: string }
  | { type: 'files.deleted'; path: string }
  | { type: 'files.grepResult'; request: number; path: string; root: string; matches: ProjectMatch[]; truncated: boolean; error?: string }
  | { type: 'files.searched'; path: string; root: string; files: string[]; changed: string[]; truncated: boolean; error?: string }
  | { type: 'error'; pane?: string; message: string }
  | AppearanceHostMessage
  | GitHostMessage
  | ForgeHostMessage
  | PreviewHostMessage
  | WorktreeHostMessage
  | CloneHostMessage
  | UpdateHostMessage
  | McpHostMessage
  | BrowserHostMessage
  | ActivityHostMessage
  | WindowHostMessage

export type WebToHostMessage =
  | { type: 'app.ready' }
  | { type: 'session.save'; session: Session }
  | { type: 'text.save'; text: Record<string, string>; keep: string[] }
  | { type: 'settings.get' }
  | { type: 'settings.save'; settings: Settings }
  | { type: 'appearance.fontSize'; fontSize: number }
  | { type: 'settings.export' }
  | { type: 'settings.import' }
  | { type: 'attention.raise'; pane: string; kind: AttentionKind; title: string; body: string }
  | { type: 'attention.test'; pane: string; kind: AttentionKind; notifications: NotificationSettings }
  | { type: 'attention.flash' }
  | { type: 'agents.installHooks' }
  | { type: 'agents.removeHooks' }
  | { type: 'agents.installCodexHooks' }
  | { type: 'agents.removeCodexHooks' }
  | { type: 'dialog.pick'; field: string; target: PickTarget }
  | { type: 'terminal.create'; pane: string; shell: string; cwd: string; cols: number; rows: number; command?: string }
  | { type: 'terminal.input'; pane: string; data: string }
  | { type: 'terminal.resize'; pane: string; cols: number; rows: number }
  | { type: 'terminal.ack'; pane: string; chars: number }
  | { type: 'terminal.close'; pane: string }
  | { type: 'terminal.activity'; panes: string[]; request?: number }
  | { type: 'terminal.drop'; pane: string; paths: string[] }
  | { type: 'terminal.dropPath'; pane: string; path: string }
  | { type: 'terminal.dropFile'; pane: string; name: string; data: string }
  | { type: 'projects.list' }
  | { type: 'projects.repositories'; request: number; project: string }
  | { type: 'projects.rememberRepository'; project: string; repository: string }
  | { type: 'context.query'; pane: string; path: string }
  | { type: 'context.open'; pane: string; path: string; target: OpenTarget }
  | { type: 'link.open'; url: string }
  | { type: 'files.watch'; paths: string[] }
  | { type: 'files.refresh' }
  | { type: 'files.open'; path: string }
  | { type: 'files.openAt'; path: string; cwd?: string; line: number; column: number; alternative?: string; alternativeLine?: number; alternativeColumn?: number }
  | { type: 'files.reveal'; path: string }
  | { type: 'files.search'; path: string }
  | { type: 'files.grep'; request: number; path: string; query: string; caseSensitive: boolean; wholeWord: boolean; regex: boolean }
  | { type: 'files.create'; path: string; name: string; kind: EntryKind }
  | { type: 'files.rename'; path: string; parent: string; name: string }
  | { type: 'files.delete'; path: string; parent: string }
  | { type: 'window.close' }
  | { type: 'window.closeCancel' }
  | AppearanceWebMessage
  | GitWebMessage
  | ForgeWebMessage
  | PreviewWebMessage
  | WorktreeWebMessage
  | CloneWebMessage
  | UpdateWebMessage
  | McpWebMessage
  | BrowserWebMessage
  | ActivityWebMessage
  | WindowWebMessage

export type HostMessageType = HostToWebMessage['type']
export type HostMessageOf<T extends HostMessageType> = Extract<HostToWebMessage, { type: T }>
