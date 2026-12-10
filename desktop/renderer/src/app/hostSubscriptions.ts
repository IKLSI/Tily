import type { AppearanceSettings, PersistenceSettings } from '../bridge/messages'
import { bridge } from '../bridge/bridge'
import { dispatchReply } from '../bridge/requestListeners'
import { receiveBrowserFailure, receiveBrowserFocused, receiveBrowserState, receiveNewBrowserPane } from '../features/browser/browserActions'
import { receiveBrowserKey } from '../features/browser/browserKeys'
import { receiveAppearance, receiveAppearanceCatalog, receiveProjects } from '../features/appearance/appearanceActions'
import { receiveMcpRequest } from '../features/mcp/mcpRequests'
import { useActivityStore } from '../features/activity/activityStore'
import { useAgentStore } from '../features/agents/agentStore'
import { useHostStore } from '../stores/hostStore'
import { usePaneStore } from '../features/terminal/paneStore'
import { useSessionStore } from '../stores/sessionStore'
import { useUiStore } from '../stores/uiStore'
import { receiveApplicationClosing } from '../features/terminal/closeGuard'
import { receiveQueriedActivity } from '../features/terminal/paneActivity'
import { queryContext, receiveContext } from '../features/terminal/contextActions'
import { receiveMergeRequestComparison, receiveMergeRequestCreated, receiveMergeRequestForm, receiveMergeRequestUpdated } from '../features/forge/mergeRequestFormActions'
import { receiveBranchMergeRequests, receiveMergeRequestList } from '../features/forge/mergeRequestActions'
import { receiveCreated, receiveDeleted, receiveGitMarks, receiveListing, receiveRenamed } from '../features/explorer/fileExplorerActions'
import { receiveContentSearch } from '../features/explorer/contentSearchActions'
import { receiveProjectFiles } from '../features/explorer/projectFileActions'
import { receivePreview, receivePreviewRequest } from '../features/preview/previewActions'
import { receivePreviewSaved, receivePreviewSaveFailed } from '../features/preview/previewEdit'
import { receiveGitConflict } from '../features/git/gitConflictActions'
import { receiveGitAutoFetchEnded, receiveGitAutoFetchStarted, receiveGitChanged, receiveGitDetails, receiveGitDiff, receiveGitDone, receiveGitFailed, receiveGitHistory, receiveGitPushRejected, receiveGitState } from '../features/git/gitReceivers'
import { insertIntoPane, joinPane } from '../features/terminal/terminalActions'
import { receiveCloneDone, receiveCloneFailed, receiveClonePlan, receiveCloneProgress, receiveCloneSuggestion } from '../features/clone/cloneReceivers'
import { receiveProjectRepositories, receiveProjectRepositoriesFailure } from '../features/projects/projectOpenActions'
import { receiveWorktreeCreated, receiveWorktreeDone, receiveWorktreeFailed, receiveWorktreePlan, receiveWorktreeSources } from '../features/worktrees/worktreeReceivers'
import { terminalRegistry } from '../features/terminal/terminalRegistry'
import { routePickedPath } from './pickedPath'
import { receiveReleaseHistory, receiveUpdateRestart, receiveUpdateState } from '../features/updates/updateActions'
import { useShortcutStore } from '../stores/shortcutStore'
import { markTextSaveFailed, primeSessionText } from '../features/terminal/textPersistence'
import { attachAllTabs, receiveTransfer } from '../features/windows/windowTransfer'
import { isDetachedWindow } from '../features/windows/windowRole'

type Unsubscribe = () => void

export interface TextAutosave {
  restart: (intervalSeconds: number) => void
  isDisposed: () => boolean
}

const SYMBOLS_FONT = '14px "Symbols Nerd Font Mono"'

const applyTerminalPreferences = (persistence: PersistenceSettings, appearance: AppearanceSettings): void => {
  terminalRegistry.configure(persistence.linesPerPane)
  terminalRegistry.setFontSize(appearance.fontSize)
  terminalRegistry.setFontFamily(appearance.fontFamily)
}

const subscribeToHello = (autosave: TextAutosave): Unsubscribe =>
  bridge.on('app.hello', (message) => {
    const detached = isDetachedWindow()
    useHostStore.getState().setHello(message.version, message.shells, message.home, message.persistence)
    if (!detached) {
      bridge.send({ type: 'settings.get' })
    }
    receiveAppearanceCatalog(message.theme)
    useShortcutStore.getState().setShortcuts(message.shortcuts)
    applyTerminalPreferences(message.persistence, message.appearance)
    if (detached) {
      return
    }
    primeSessionText(message.session, message.text)
    const restoreSession = () => {
      if (autosave.isDisposed()) {
        return
      }
      useSessionStore.getState().load(message.session)
      autosave.restart(message.persistence.textIntervalSeconds)
    }
    void document.fonts.load(SYMBOLS_FONT).then(restoreSession, (error) => {
      console.error('Chargement de la police des symboles impossible :', error)
      restoreSession()
    })
  })

const subscribeToSettings = (autosave: TextAutosave): Unsubscribe[] => {
  const { applySettings, setImportedPreferences } = useHostStore.getState()
  return [
    bridge.on('settings.result', (message) => {
      applySettings({ settings: message.settings, shellSettings: message.shellSettings, files: message.files, warnings: message.warnings, agents: message.agents, mcp: message.mcp, shortcutDefaults: message.shortcutDefaults }, message.shells, message.persistence)
      useShortcutStore.getState().setShortcuts(message.settings.shortcuts)
      if (!message.saved) {
        return
      }
      applyTerminalPreferences(message.persistence, message.settings.appearance)
      autosave.restart(message.persistence.textIntervalSeconds)
      useUiStore.getState().closeSettings()
    }),
    bridge.on('settings.imported', (message) => setImportedPreferences({ settings: message.settings, path: message.path, warnings: message.warnings })),
    bridge.on('dialog.picked', (message) => routePickedPath(message.field, message.path)),
    bridge.on('appearance.theme', (message) => receiveAppearance(message.state)),
    bridge.on('appearance.projectsResolved', (message) => receiveProjects(message.projects)),
    bridge.on('appearance.changed', (message) => terminalRegistry.setFontSize(message.fontSize)),
    bridge.on('window.receive', (message) => receiveTransfer(message.payload)),
    bridge.on('window.closeRequested', () => void attachAllTabs()),
    bridge.on('update.state', (message) => receiveUpdateState(message)),
    bridge.on('update.restart', receiveUpdateRestart),
    bridge.on('update.history', (message) => receiveReleaseHistory(message.releases, message.error)),
  ]
}

const subscribeToTerminals = (): Unsubscribe[] => {
  const { setPanePath } = useSessionStore.getState()
  const { markFailed, markExited, markPathMissing, markAlive, showDevServer, clearDevServer } = usePaneStore.getState()
  return [
    bridge.on('app.closing', (message) => receiveApplicationClosing(message.activity)),
    bridge.on('session.saveFailed', () => markTextSaveFailed()),
    bridge.on('terminal.activityResult', (message) => receiveQueriedActivity(message.request, message.panes)),
    bridge.on('activity.state', (message) => useActivityStore.getState().setUsage(message.panes, message.host)),
    bridge.on('activity.electron', (message) => useActivityStore.getState().setElectron(message.processes)),
    bridge.on('agent.states', (message) => useAgentStore.getState().setAgents(message.panes)),
    bridge.on('agent.join', (message) => joinPane(message.pane)),
    bridge.on('terminal.output', (message) => terminalRegistry.write(message.pane, message.data)),
    bridge.on('terminal.dropped', (message) => insertIntoPane(message.pane, message.text)),
    bridge.on('terminal.cwd', (message) => {
      setPanePath(message.pane, message.path)
      markAlive(message.pane)
      queryContext(message.pane)
    }),
    bridge.on('terminal.pathMissing', (message) => markPathMissing(message.pane, message.path, message.fallback)),
    bridge.on('terminal.devServer', (message) => showDevServer(message.pane, message.url)),
    bridge.on('terminal.exit', (message) => {
      terminalRegistry.markExited(message.pane, message.code)
      markExited(message.pane, message.code)
      clearDevServer(message.pane)
    }),
    bridge.on('context.result', (message) => receiveContext(message.pane, message.path, message.git)),
    bridge.on('mcp.request', (message) => void receiveMcpRequest(message)),
    bridge.on('error', (message) => {
      if (message.pane) {
        markFailed(message.pane, message.message)
      }
    }),
  ]
}

const subscribeToFiles = (): Unsubscribe[] => [
  bridge.on('projects.listed', (message) => useHostStore.getState().setProjects(message.root, message.projects, message.error ?? null)),
  bridge.on('projects.repositoriesFound', (message) => ('error' in message ? receiveProjectRepositoriesFailure(message.request) : receiveProjectRepositories(message.request, message.sources))),
  bridge.on('files.listed', (message) => receiveListing(message.path, message.entries, message.total, message.error)),
  bridge.on('files.created', (message) => receiveCreated(message.path)),
  bridge.on('files.searched', receiveProjectFiles),
  bridge.on('files.grepResult', receiveContentSearch),
  bridge.on('files.gitMarks', (message) => receiveGitMarks(message.root ?? null, message.marks)),
  bridge.on('files.renamed', (message) => receiveRenamed(message.path, message.target)),
  bridge.on('files.deleted', (message) => receiveDeleted(message.path)),
  bridge.on('preview.loaded', receivePreview),
  bridge.on('preview.requested', receivePreviewRequest),
  bridge.on('preview.saved', receivePreviewSaved),
  bridge.on('preview.saveFailed', receivePreviewSaveFailed),
  bridge.on('browser.state', (message) => receiveBrowserState(message.state)),
  bridge.on('browser.newPane', (message) => receiveNewBrowserPane(message.pane, message.url)),
  bridge.on('browser.focused', (message) => receiveBrowserFocused(message.pane)),
  bridge.on('browser.key', (message) => receiveBrowserKey(message.key)),
  bridge.on('browser.failed', (message) => receiveBrowserFailure(message.pane, message.message)),
  bridge.on('browser.reply', (message) => dispatchReply(message.type, message.request, message)),
]

const subscribeToGit = (): Unsubscribe[] => [
  bridge.on('forge.listed', (message) => receiveMergeRequestList(message.request, message.list, message.error)),
  bridge.on('forge.branchListed', (message) => receiveBranchMergeRequests(message.path, message.branch, message.result)),
  bridge.on('forge.formLoaded', (message) => receiveMergeRequestForm(message.request, message.form, message.error)),
  bridge.on('forge.compared', (message) => receiveMergeRequestComparison(message.request, message.branch, message.error)),
  bridge.on('forge.updated', (message) => receiveMergeRequestUpdated(message.request, message.path, message.source, message.updated, message.error)),
  bridge.on('forge.created', (message) => receiveMergeRequestCreated(message.request, message.path, message.source, message.created, message.error)),
  bridge.on('git.state', (message) => receiveGitState(message.path, message.state, message.error, message.displayRoot)),
  bridge.on('git.changed', (message) => receiveGitChanged(message.path)),
  bridge.on('git.history', (message) => receiveGitHistory(message.history, message.error)),
  bridge.on('git.diff', (message) => receiveGitDiff(message.request, message.result, message.error)),
  bridge.on('git.conflict', (message) => receiveGitConflict(message.request, message.result, message.error)),
  bridge.on('git.details', (message) => receiveGitDetails(message.request, message.result, message.error)),
  bridge.on('git.done', (message) => receiveGitDone(message.operation, message.message, message.warning, message.output)),
  bridge.on('git.failed', (message) => receiveGitFailed(message.operation, message.message, message.output, message.code)),
  bridge.on('git.pushRejected', (message) => receiveGitPushRejected(message.operation, message.branch, message.message, message.output)),
  bridge.on('git.autoFetchStarted', (message) => receiveGitAutoFetchStarted(message.path)),
  bridge.on('git.autoFetchEnded', receiveGitAutoFetchEnded),
]

const subscribeToWorktrees = (): Unsubscribe[] => [
  bridge.on('clone.suggested', (message) => receiveCloneSuggestion(message.request, message.address)),
  bridge.on('clone.planned', (message) => receiveClonePlan(message.request, message.plan, message.roots)),
  bridge.on('clone.progress', (message) => receiveCloneProgress(message.message)),
  bridge.on('clone.done', (message) => receiveCloneDone(message.request, message.path, message.name, message.install, message.claude)),
  bridge.on('clone.failed', (message) => receiveCloneFailed(message.request, message.message, message.output)),
  bridge.on('worktrees.sourcesFound', (message) => dispatchReply(message.type, message.request, message) || 'error' in message || receiveWorktreeSources(message.request, message.sources)),
  bridge.on('worktrees.planned', (message) => dispatchReply(message.type, message.request, message) || receiveWorktreePlan(message.request, message.plan)),
  bridge.on('worktrees.listed', (message) => dispatchReply(message.type, message.request, message)),
  bridge.on('worktrees.created', (message) => dispatchReply(message.type, message.request, message) || receiveWorktreeCreated(message.request, message.path, message.name, message.install, message.claude)),
  bridge.on('worktrees.done', (message) => {
    dispatchReply(message.type, message.request, message)
    receiveWorktreeDone(message.request)
  }),
  bridge.on('worktrees.failed', (message) => {
    dispatchReply(message.type, message.request, message)
    receiveWorktreeFailed(message.request, message.operation, message.message, message.output)
  }),
]

export const subscribeToHost = (autosave: TextAutosave): Unsubscribe[] => [
  subscribeToHello(autosave),
  ...subscribeToSettings(autosave),
  ...subscribeToTerminals(),
  ...subscribeToFiles(),
  ...subscribeToGit(),
  ...subscribeToWorktrees(),
]
