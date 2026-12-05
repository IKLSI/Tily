import { useEffect } from 'react'
import { clearSeenCommandNotices } from '../features/terminal/commandNotices'
import { startAttentionNotifier } from '../features/agents/attentionNotifier'
import { bridge } from '../bridge/bridge'
import { receiveBrowserFailure, receiveBrowserFocused, receiveBrowserState, receiveNewBrowserPane } from '../features/browser/browserActions'
import { receiveBrowserKey } from '../features/browser/browserKeys'
import { disposeMissingBrowsers, startBrowserLayer } from '../features/browser/browserLayer'
import { preloadViews } from './lazyViews'
import { dispatchReply } from '../bridge/requestListeners'
import { AppShell } from './AppShell'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { receiveAppearance, receiveAppearanceCatalog, receiveProjects, startAppearanceProjects } from '../features/appearance/appearanceActions'
import { receiveMcpRequest } from '../features/mcp/mcpRequests'
import { allPanes, restoredSessionLabel } from '../model/session'
import { useActivityStore } from '../features/activity/activityStore'
import { useAgentStore } from '../features/agents/agentStore'
import { StatusLevel, useHostStore } from '../stores/hostStore'
import { usePaneStore } from '../features/terminal/paneStore'
import { useSessionStore } from '../stores/sessionStore'
import { useUiStore } from '../stores/uiStore'
import { receiveActivity, receiveApplicationClosing } from '../features/terminal/closeGuard'
import { receiveQueriedActivity } from '../features/terminal/paneActivity'
import { queryContext, receiveContext } from '../features/terminal/contextActions'
import { receiveMergeRequestComparison, receiveMergeRequestCreated, receiveMergeRequestForm, receiveMergeRequestUpdated } from '../features/forge/mergeRequestFormActions'
import { receiveBranchMergeRequests, receiveMergeRequestList } from '../features/forge/mergeRequestActions'
import { startExternalDrops } from '../features/terminal/externalDrop'
import { receiveCreated, receiveDeleted, receiveGitMarks, receiveListing, receiveRenamed } from '../features/explorer/fileExplorerActions'
import { receiveProjectFiles } from '../features/explorer/projectFileActions'
import { receivePreview, receivePreviewRequest, startTabPreviews } from '../features/preview/previewActions'
import { receivePreviewSaved, receivePreviewSaveFailed } from '../features/preview/previewEdit'
import { receiveGitConflict } from '../features/git/gitConflictActions'
import { receiveGitAutoFetchEnded, receiveGitAutoFetchStarted, receiveGitChanged, receiveGitDetails, receiveGitDiff, receiveGitDone, receiveGitFailed, receiveGitHistory, receiveGitPushRejected, receiveGitState } from '../features/git/gitReceivers'
import { insertIntoPane, joinPane } from '../features/terminal/terminalActions'
import { CLONE_FOLDER_FIELD } from '../features/clone/cloneActions'
import { receiveCloneDone, receiveCloneFailed, receiveCloneFolderPicked, receiveClonePlan, receiveCloneProgress, receiveCloneSuggestion } from '../features/clone/cloneReceivers'
import { WORKTREE_FOLDER_FIELD, WORKTREE_REPOSITORY_FIELD } from '../features/worktrees/worktreeActions'
import { PROJECT_REPOSITORY_FIELD, receiveProjectRepositories, receiveProjectRepositoryPicked, receiveProjectRepositoryRemembered } from '../features/projects/projectOpenActions'
import {
  receiveWorktreeCreated,
  receiveWorktreeDone,
  receiveWorktreeFailed,
  receiveWorktreePlan,
  receiveWorktreeProgress,
  receiveWorktreePurged,
  receiveWorktreePurging,
  receiveWorktreeFolderPicked,
  receiveWorktreeRepositoryPicked,
  receiveWorktreeSources,
} from '../features/worktrees/worktreeReceivers'
import { terminalRegistry } from '../features/terminal/terminalRegistry'
import { receiveReleaseHistory, receiveUpdateRestart, receiveUpdateState } from '../features/updates/updateActions'
import { useShortcutStore } from '../stores/shortcutStore'
import { forgetRemovedText, markTextSaveFailed, primeSessionText, startTextAutosave } from '../features/terminal/textPersistence'
import { Spinner } from '../components/Spinner'
import { attachAllTabs, isTransferring, receiveTransfer } from '../features/windows/windowTransfer'
import { isDetachedWindow } from '../features/windows/windowRole'

const SAVE_DEBOUNCE_MS = 500
const detached = isDetachedWindow()

export default function App() {
  const session = useSessionStore((state) => state.session)
  const connected = useHostStore((state) => state.connected)
  const status = useHostStore((state) => state.status)

  useEffect(() => {
    const { load, setPanePath } = useSessionStore.getState()
    const { setHello, setStatus, setProjects, setUnsaved, applySettings, setPickedPath, setImportedPreferences } = useHostStore.getState()
    let stopAutosave: (() => void) | undefined
    const stopNotifier = startAttentionNotifier()
    const stopExternalDrops = startExternalDrops()
    const stopTabPreviews = startTabPreviews()
    const stopBrowserLayer = startBrowserLayer()
    const stopAppearanceProjects = detached ? () => {} : startAppearanceProjects()
    const stopPreload = preloadViews()
    const { markFailed, markExited, markPathMissing, markAlive, showDevServer, clearDevServer } = usePaneStore.getState()
    const subscriptions = [
      bridge.on('app.hello', (message) => {
        setHello(message.version, message.shells, message.home, message.persistence)
        if (!detached) {
          bridge.send({ type: 'settings.get' })
        }
        receiveAppearanceCatalog(message.theme)
        useShortcutStore.getState().setShortcuts(message.shortcuts)
        terminalRegistry.configure(message.persistence.linesPerPane)
        terminalRegistry.setFontSize(message.appearance.fontSize)
        terminalRegistry.setFontFamily(message.appearance.fontFamily)
        if (detached) {
          return
        }
        primeSessionText(message.session, message.text)
        const restoreSession = () => {
          load(message.session)
          stopAutosave?.()
          stopAutosave = startTextAutosave(message.persistence.textIntervalSeconds)
          if (message.recovery) {
            setStatus(message.recovery, StatusLevel.Warning)
          } else {
            setStatus(`Session restaurée${restoredSessionLabel(message.session)} : nouveaux shells, aucune commande rejouée.`)
          }
        }
        void document.fonts.load('14px "Symbols Nerd Font Mono"').then(restoreSession, (error) => {
          console.error('Chargement de la police des symboles impossible :', error)
          restoreSession()
        })
      }),
      bridge.on('window.receive', (message) => receiveTransfer(message.payload)),
      bridge.on('window.closeRequested', () => void attachAllTabs()),
      bridge.on('appearance.theme', (message) => receiveAppearance(message.state)),
      bridge.on('appearance.projectsResolved', (message) => receiveProjects(message.projects)),
      bridge.on('appearance.changed', (message) => {
        terminalRegistry.setFontSize(message.fontSize)
        setStatus(`Taille du texte des terminaux : ${message.fontSize} px`)
      }),
      bridge.on('settings.result', (message) => {
        applySettings({ settings: message.settings, shellSettings: message.shellSettings, files: message.files, warnings: message.warnings, agents: message.agents, mcp: message.mcp, shortcutDefaults: message.shortcutDefaults }, message.shells, message.persistence)
        useShortcutStore.getState().setShortcuts(message.settings.shortcuts)
        if (!message.saved) {
          return
        }
        terminalRegistry.configure(message.persistence.linesPerPane)
        terminalRegistry.setFontSize(message.settings.appearance.fontSize)
        terminalRegistry.setFontFamily(message.settings.appearance.fontFamily)
        stopAutosave?.()
        stopAutosave = startTextAutosave(message.persistence.textIntervalSeconds)
        useUiStore.getState().closeSettings()
        const warnings = message.warnings.join(' ')
        setStatus(warnings.length > 0 ? `Réglages enregistrés. ${warnings}` : 'Réglages enregistrés et appliqués.', warnings.length > 0 ? StatusLevel.Warning : StatusLevel.Info)
      }),
      bridge.on('dialog.picked', (message) => {
        if (message.field === WORKTREE_REPOSITORY_FIELD) {
          receiveWorktreeRepositoryPicked(message.path)
        } else if (message.field === WORKTREE_FOLDER_FIELD) {
          receiveWorktreeFolderPicked(message.path)
        } else if (message.field === CLONE_FOLDER_FIELD) {
          receiveCloneFolderPicked(message.path)
        } else if (message.field === PROJECT_REPOSITORY_FIELD) {
          receiveProjectRepositoryPicked(message.path)
        } else {
          setPickedPath({ field: message.field, path: message.path })
        }
      }),
      bridge.on('settings.exported', (message) => setStatus(`Préférences exportées dans ${message.path}.`)),
      bridge.on('settings.imported', (message) => {
        setImportedPreferences({ settings: message.settings, path: message.path, warnings: message.warnings })
        setStatus(`Préférences lues depuis ${message.path} : Enregistrer remplace la configuration actuelle.`)
      }),
      bridge.on('app.closing', (message) => receiveApplicationClosing(message.activity)),
      bridge.on('terminal.activityResult', (message) => {
        if (!receiveQueriedActivity(message.request, message.panes)) {
          receiveActivity(message.panes)
        }
      }),
      bridge.on('activity.state', (message) => useActivityStore.getState().setUsage(message.panes, message.host)),
      bridge.on('activity.electron', (message) => useActivityStore.getState().setElectron(message.processes)),
      bridge.on('agent.states', (message) => useAgentStore.getState().setAgents(message.panes)),
      bridge.on('agent.join', (message) => joinPane(message.pane)),
      bridge.on('session.saved', () => setUnsaved(false)),
      bridge.on('session.saveFailed', (message) => {
        setUnsaved(true)
        markTextSaveFailed()
        setStatus(`${message.message} Les changements ne sont pas enregistrés.`, StatusLevel.Error)
      }),
      bridge.on('terminal.output', (message) => terminalRegistry.write(message.pane, message.data)),
      bridge.on('terminal.dropped', (message) => insertIntoPane(message.pane, message.text)),
      bridge.on('terminal.cwd', (message) => {
        setPanePath(message.pane, message.path)
        markAlive(message.pane)
        queryContext(message.pane)
      }),
      bridge.on('terminal.pathMissing', (message) => markPathMissing(message.pane, message.path, message.fallback)),
      bridge.on('terminal.devServer', (message) => showDevServer(message.pane, message.url)),
      bridge.on('projects.listed', (message) => setProjects(message.root, message.projects, message.error ?? null)),
      bridge.on('projects.repositoriesFound', (message) => receiveProjectRepositories(message.request, message.sources)),
      bridge.on('projects.repositoryRemembered', (message) => receiveProjectRepositoryRemembered(message.project, message.repository)),
      bridge.on('context.result', (message) => receiveContext(message.pane, message.path, message.git)),
      bridge.on('files.listed', (message) => receiveListing(message.path, message.entries, message.total, message.error)),
      bridge.on('files.created', (message) => receiveCreated(message.path)),
      bridge.on('files.searched', receiveProjectFiles),
      bridge.on('files.gitMarks', (message) => receiveGitMarks(message.root, message.marks)),
      bridge.on('files.renamed', (message) => receiveRenamed(message.path, message.target)),
      bridge.on('files.deleted', (message) => receiveDeleted(message.path)),
      bridge.on('preview.loaded', receivePreview),
      bridge.on('preview.requested', receivePreviewRequest),
      bridge.on('preview.saved', receivePreviewSaved),
      bridge.on('preview.saveFailed', receivePreviewSaveFailed),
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
      bridge.on('clone.suggested', (message) => receiveCloneSuggestion(message.request, message.address)),
      bridge.on('clone.planned', (message) => receiveClonePlan(message.request, message.plan, message.roots)),
      bridge.on('clone.progress', (message) => receiveCloneProgress(message.message)),
      bridge.on('clone.done', (message) => receiveCloneDone(message.request, message.path, message.name, message.install, message.claude, message.message)),
      bridge.on('clone.failed', (message) => receiveCloneFailed(message.request, message.message, message.output)),
      bridge.on('worktrees.sourcesFound', (message) => dispatchReply(message.type, message.request, message) || receiveWorktreeSources(message.request, message.sources)),
      bridge.on('worktrees.planned', (message) => dispatchReply(message.type, message.request, message) || receiveWorktreePlan(message.request, message.plan)),
      bridge.on('worktrees.listed', (message) => dispatchReply(message.type, message.request, message)),
      bridge.on('worktrees.progress', (message) => receiveWorktreeProgress(message.message)),
      bridge.on('worktrees.created', (message) => dispatchReply(message.type, message.request, message) || receiveWorktreeCreated(message.path, message.name, message.install, message.claude)),
      bridge.on('worktrees.done', (message) => {
        dispatchReply(message.type, message.request, message)
        receiveWorktreeDone(message.request, message.message, message.warnings)
      }),
      bridge.on('worktrees.failed', (message) => {
        dispatchReply(message.type, message.request, message)
        receiveWorktreeFailed(message.request, message.operation, message.message, message.output)
      }),
      bridge.on('worktrees.purging', (message) => receiveWorktreePurging(message.name, message.files, message.elapsedMs)),
      bridge.on('worktrees.purged', (message) => receiveWorktreePurged(message.names, message.files, message.elapsedMs, message.remaining)),
      bridge.on('update.state', (message) => receiveUpdateState(message)),
      bridge.on('update.restart', receiveUpdateRestart),
      bridge.on('update.history', (message) => receiveReleaseHistory(message.releases, message.error)),
      bridge.on('mcp.request', (message) => void receiveMcpRequest(message)),
      bridge.on('browser.state', (message) => receiveBrowserState(message.state)),
      bridge.on('browser.newPane', (message) => receiveNewBrowserPane(message.pane, message.url)),
      bridge.on('browser.focused', (message) => receiveBrowserFocused(message.pane)),
      bridge.on('browser.key', (message) => receiveBrowserKey(message.key)),
      bridge.on('browser.failed', (message) => receiveBrowserFailure(message.pane, message.message)),
      bridge.on('browser.reply', (message) => dispatchReply(message.type, message.request, message)),
      bridge.on('terminal.exit', (message) => {
        terminalRegistry.markExited(message.pane, message.code)
        markExited(message.pane, message.code)
        clearDevServer(message.pane)
      }),
      bridge.on('error', (message) => {
        setStatus(message.message, StatusLevel.Error)
        if (message.pane) {
          markFailed(message.pane, message.message)
        }
      }),
    ]
    if (bridge.available) {
      bridge.send({ type: 'app.ready' })
    } else {
      setStatus('Cette page doit être ouverte dans l’hôte Tily : aucun pont détecté.', StatusLevel.Error)
    }
    return () => {
      stopNotifier()
      stopExternalDrops()
      stopTabPreviews()
      stopBrowserLayer()
      stopAppearanceProjects()
      stopPreload()
      stopAutosave?.()
      subscriptions.forEach((unsubscribe) => unsubscribe())
    }
  }, [])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    return useSessionStore.subscribe((state, previous) => {
      if (!state.session || state.session === previous.session) {
        return
      }
      const livePaneIds = new Set(allPanes(state.session).map((pane) => pane.id))
      const removed = terminalRegistry.disposeMissing(livePaneIds)
      disposeMissingBrowsers(livePaneIds)
      clearSeenCommandNotices()
      clearTimeout(timer)
      if (detached) {
        if (state.session.workspaces.length === 0 && !isTransferring()) {
          bridge.send({ type: 'window.empty' })
        }
        return
      }
      timer = setTimeout(() => {
        bridge.send({ type: 'session.save', session: state.session! })
        if (removed) {
          forgetRemovedText()
        }
      }, SAVE_DEBOUNCE_MS)
    })
  }, [])

  if (!session || !connected || session.workspaces.length === 0) {
    return (
      <div role="status" className="flex h-full items-center justify-center gap-2 text-tily-muted">
        <Spinner size={14} />
        <span>{status.text}</span>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <AppShell session={session} />
    </ErrorBoundary>
  )
}
