import { longestWaitingFirst, waitedFor, waitingPanes } from '../agents/agentSummary'
import { bridge } from '../../bridge/bridge'
import type { GitContext, ShellProfile } from '../../bridge/messages'
import { BrowserPlacement, openBrowser, openDevServer } from '../browser/browserActions'
import { Command, revealWorkspacePanel, runCommand } from '../keyboard/shortcuts'
import { openWorkspaceFilter } from '../workspaces/workspaceFilterActions'
import { createGroupAndRename } from '../workspaces/workspaceGroupActions'
import { findGroup, groupMembers } from '../../model/workspaceGroups'
import { openGroupColorDialog } from '../appearance/appearanceActions'
import { workspaceTreeUnfolded } from '../../model/workspaceTree'
import { shortcutText } from '../keyboard/shortcutLabels'
import { DEFAULT_FONT_SIZE, MAX_FONT_SIZE, MIN_FONT_SIZE } from '../../model/appearance'
import { activePane, activeTab, activeWorkspace, distinctTabName, distinctWorkspaceName, FAVORITES_MAX, folderName, isLeaf, panesOf, RightPanelView, type Pane, type Session } from '../../model/session'
import { openPanelView } from '../right-panel/rightPanel'
import { refreshFolders } from '../explorer/fileExplorerActions'
import { openContentSearch } from '../explorer/contentSearchActions'
import { openFilePicker } from '../explorer/projectFileActions'
import { refreshRepository } from '../git/gitRequests'
import { canSearchCommits, openCommitPicker } from '../git/commitSearch'
import { useAgentStore } from '../agents/agentStore'
import { useExplorerStore } from '../explorer/explorerStore'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { RenameOrigin, useUiStore } from '../../stores/uiStore'
import { closeGroupKeepingText, closeOtherTabsKeepingText, closeTabKeepingText, closeTabsToRightKeepingText, closeWorkspaceKeepingText, duplicateTabKeepingLayout, movePaneToTab, restoreClosedTab, restoreClosedTabAt } from '../terminal/tabLifecycle'
import { MergePlacement, mergeTabIntoTab, tabMergeTargets } from '../terminal/tabMerge'
import { clearPaneScrollback, copyLastCommandOutput, joinPane } from '../terminal/terminalActions'
import { attachTab, detachTab } from '../windows/windowTransfer'
import { isDetachedWindow } from '../windows/windowRole'
import { terminalRegistry } from '../terminal/terminalRegistry'
import { usePaneStore } from '../terminal/paneStore'
import { OpenTarget } from '../../bridge/messages'
import { copyPaneBranch, copyPanePath, openPaneFolder } from '../terminal/contextActions'
import { WorktreePickerKind } from '../worktrees/worktreeStore'
import { branchKey, useForgeStore } from '../forge/forgeStore'
import { canEditMergeRequest, createMergeRequestLabel, editMergeRequestLabel, openMergeRequestEditForm, openMergeRequestForm } from '../forge/mergeRequestFormActions'
import { openWorktreePicker, requestWorktreeRemoval } from '../worktrees/worktreeActions'
import { worktreeTarget } from '../worktrees/worktreePaths'
import type { SearchItem } from './searchFilter'

enum PaletteKind {
  Command = 'command',
  Attention = 'attention',
  Workspace = 'workspace',
  Tab = 'tab',
  Pane = 'pane',
}

export interface PaletteItem extends SearchItem {
  kind: PaletteKind
  run: () => void
}

const SEPARATOR = ' · '
const FAVORITES_FULL_NOTICE = `Pas plus de ${FAVORITES_MAX} favoris : retirez une étoile avant d’en ajouter une.`
const ATTENTION_PREFIX = 'attention-'
const MOVE_TAB_PREFIX = 'move-tab-'
const JOIN_TAB_PREFIX = 'join-tab-'
const MERGE_TAB_PREFIX = 'merge-tab-'
const MERGE_TAB_PREFIXES = Object.values(MergePlacement).map((placement) => `${MERGE_TAB_PREFIX}${placement}-`)

const requestFontSize = (fontSize: number): void => bridge.send({ type: 'appearance.fontSize', fontSize })

const fontSizeItems = (): PaletteItem[] => {
  const size = terminalRegistry.fontSize()
  return [
    ...(size < MAX_FONT_SIZE ? [command('font-larger', `Agrandir le texte des terminaux (${size + 1} px)`, () => requestFontSize(size + 1))] : []),
    ...(size > MIN_FONT_SIZE ? [command('font-smaller', `Réduire le texte des terminaux (${size - 1} px)`, () => requestFontSize(size - 1))] : []),
    ...(size !== DEFAULT_FONT_SIZE ? [command('font-default', `Taille du texte des terminaux par défaut (${DEFAULT_FONT_SIZE} px)`, () => requestFontSize(DEFAULT_FONT_SIZE))] : []),
  ]
}

const showAndRun = (view: RightPanelView, run: () => void): void => {
  openPanelView(view)
  run()
}

const command = (id: string, label: string, run: () => void, hint?: string): PaletteItem => ({ id, kind: PaletteKind.Command, label, hint, favorite: false, run })

const commandItems = (session: Session, shells: ShellProfile[]): PaletteItem[] => {
  const store = useSessionStore.getState()
  const ui = useUiStore.getState()
  const workspace = activeWorkspace(session)
  const tab = workspace ? activeTab(workspace) : undefined
  const items: PaletteItem[] = [
    command('new-tab', 'Nouvel onglet', () => runCommand(Command.NewTab), shortcutText(Command.NewTab)),
    command('new-claude-tab', 'Nouvel onglet Claude Code', () => runCommand(Command.NewClaudeTab), shortcutText(Command.NewClaudeTab)),
    ...shells.map((shell) => command(`new-tab-${shell.id}`, `Nouvel onglet${SEPARATOR}${shell.name}`, () => store.newTab(shell.id))),
    command('split-x', 'Split côte à côte', () => runCommand(Command.SplitSideBySide), shortcutText(Command.SplitSideBySide)),
    command('split-y', 'Split haut / bas', () => runCommand(Command.SplitTopBottom), shortcutText(Command.SplitTopBottom)),
    command('browser-beside', 'Navigateur côte à côte', () => runCommand(Command.OpenBrowser), shortcutText(Command.OpenBrowser)),
    command('browser-below', 'Navigateur en dessous', () => openBrowser(BrowserPlacement.Below)),
    command('browser-tab', 'Navigateur dans un nouvel onglet', () => openBrowser(BrowserPlacement.Tab)),
    command('close-pane', 'Fermer le pane actif', () => runCommand(Command.ClosePane), shortcutText(Command.ClosePane)),
    command('toggle-zoom', 'Agrandir / réduire le pane actif', () => runCommand(Command.TogglePaneZoom), shortcutText(Command.TogglePaneZoom)),
    command('join-waiting', 'Rejoindre l’agent en attente suivant', () => runCommand(Command.JoinWaitingAgent), shortcutText(Command.JoinWaitingAgent)),
    command('next-tab', 'Onglet suivant', () => runCommand(Command.NextTab), shortcutText(Command.NextTab)),
    command('previous-tab', 'Onglet précédent', () => runCommand(Command.PreviousTab), shortcutText(Command.PreviousTab)),
    command('new-workspace', 'Nouveau workspace', () => runCommand(Command.NewWorkspace), shortcutText(Command.NewWorkspace)),
    command('projects', 'Ouvrir un projet', () => runCommand(Command.Projects), shortcutText(Command.Projects)),
    command('create-worktree', 'Créer un worktree…', () => runCommand(Command.CreateWorktree), shortcutText(Command.CreateWorktree)),
    command('clone-repository', 'Cloner un dépôt…', () => runCommand(Command.CloneRepository)),
    command('open-worktree', 'Ouvrir un worktree…', () => openWorktreePicker(WorktreePickerKind.Open)),
    command('toggle-explorer', 'Afficher / masquer les fichiers', () => runCommand(Command.ToggleExplorer), shortcutText(Command.ToggleExplorer)),
    command('toggle-git', 'Afficher / masquer Git', () => runCommand(Command.ToggleGit), shortcutText(Command.ToggleGit)),
    command('toggle-notes', 'Afficher / masquer les notes du workspace', () => runCommand(Command.ToggleNotes), shortcutText(Command.ToggleNotes)),
    command('settings', 'Paramètres', () => runCommand(Command.Settings), shortcutText(Command.Settings)),
    command('release-notes', 'Notes de version…', () => runCommand(Command.ReleaseNotes), shortcutText(Command.ReleaseNotes)),
    command('appearance-settings', 'Couleur de Tily…', () => runCommand(Command.AppearanceSettings), shortcutText(Command.AppearanceSettings)),
    command('settings-export', 'Exporter les préférences…', () => {
      runCommand(Command.Settings)
      bridge.send({ type: 'settings.export' })
    }),
    command('settings-import', 'Importer les préférences…', () => {
      runCommand(Command.Settings)
      bridge.send({ type: 'settings.import' })
    }),
    command('search-terminals', 'Rechercher dans tous les terminaux…', () => runCommand(Command.SearchTerminals), shortcutText(Command.SearchTerminals)),
    command('restore-tab', 'Rouvrir le dernier onglet fermé', restoreClosedTab, shortcutText(Command.RestoreTab)),
    command('toggle-sidebar', session.sidebarCollapsed ? 'Afficher les workspaces' : 'Masquer les workspaces', () => runCommand(Command.ToggleSidebar), shortcutText(Command.ToggleSidebar)),
    command('focus-sidebar', 'Aller au panneau des workspaces', revealWorkspacePanel),
    command('sort-workspaces', 'Trier workspaces et onglets par ordre alphabétique', () => runCommand(Command.SortWorkspaces), shortcutText(Command.SortWorkspaces)),
    command('toggle-workspace-folding', `${workspaceTreeUnfolded(session) ? 'Tout replier' : 'Tout déplier'} dans le panneau des workspaces`, () => runCommand(Command.ToggleWorkspaceFolding), shortcutText(Command.ToggleWorkspaceFolding)),
    ...(session.groups.length > 0 ? [command('toggle-groups-folding', session.groups.some((group) => !group.collapsed) ? 'Replier tous les groupes' : 'Déplier tous les groupes', () => useSessionStore.getState().setAllGroupsCollapsed(useSessionStore.getState().session?.groups.some((group) => !group.collapsed) ?? false))] : []),
    command('filter-workspaces', 'Filtrer workspaces et onglets dans le panneau', openWorkspaceFilter),
  ]
  const workspaceGroup = workspace ? findGroup(session, workspace.group) : undefined
  if (workspace) {
    items.push(
      command('rename-workspace', 'Renommer le workspace', () => ui.startRenamingWorkspace(workspace.id, RenameOrigin.Panel)),
      command('workspace-color', `Couleur du workspace ou du projet…${SEPARATOR}${workspace.name}`, () => runCommand(Command.WorkspaceColor), shortcutText(Command.WorkspaceColor)),
      command('create-group-with-workspace', 'Nouveau groupe avec le workspace', () => createGroupAndRename(workspace.id)),
      ...session.groups.filter((group) => group.id !== workspace.group).map((group) => command(`join-group-${group.id}`, `Déplacer le workspace dans le groupe${SEPARATOR}${group.name}`, () => store.joinGroup(workspace.id, group.id))),
      ...(workspaceGroup
        ? [
            command('leave-group', `Retirer du groupe${SEPARATOR}${workspaceGroup.name}`, () => store.leaveGroup(workspace.id)),
            command('rename-group', `Renommer le groupe${SEPARATOR}${workspaceGroup.name}`, () => ui.startRenamingGroup(workspaceGroup.id)),
            command('group-color', `Couleur du groupe…${SEPARATOR}${workspaceGroup.name}`, () => openGroupColorDialog(workspaceGroup.id)),
            command('dissolve-group', `Dissoudre le groupe${SEPARATOR}${workspaceGroup.name}`, () => store.dissolveGroup(workspaceGroup.id)),
            command('close-group', `Fermer les workspaces du groupe${SEPARATOR}${workspaceGroup.name}`, () => closeGroupKeepingText(workspaceGroup.id)),
          ]
        : []),
      command('move-workspace-up', 'Monter le workspace', () => store.moveWorkspace(workspace.id, -1)),
      command('move-workspace-down', 'Descendre le workspace', () => store.moveWorkspace(workspace.id, 1)),
      command('close-workspace', `Fermer le workspace${SEPARATOR}${workspace.name}`, () => closeWorkspaceKeepingText(workspace.id)),
    )
  }
  if (tab) {
    const paneId = tab.active
    const devServers = usePaneStore.getState().devServers[paneId] ?? []
    items.push(
      command('copy-path', 'Copier le chemin du pane actif', () => copyPanePath(paneId)),
      command('previous-command', 'Remonter à la commande précédente du pane actif', () => runCommand(Command.PreviousCommand), shortcutText(Command.PreviousCommand)),
      command('next-command', 'Descendre à la commande suivante du pane actif', () => runCommand(Command.NextCommand), shortcutText(Command.NextCommand)),
      command('search-terminal', 'Rechercher dans le terminal du pane actif', () => runCommand(Command.SearchTerminal), shortcutText(Command.SearchTerminal)),
      command('copy-last-output', 'Copier la sortie de la dernière commande du pane actif', () => copyLastCommandOutput(paneId)),
      ...devServers.map((url) => command(`open-dev-server-${url}`, `Ouvrir le serveur de dev dans un navigateur${SEPARATOR}${url}`, () => openDevServer(paneId, url))),
      command('clear-scrollback', 'Effacer l’historique de défilement du pane actif', () => clearPaneScrollback(paneId)),
      command('open-file', 'Ouvrir un fichier du projet…', openFilePicker),
      command('search-project', 'Rechercher dans les fichiers du projet…', openContentSearch),
      command('open-editor', 'Ouvrir le dossier du pane actif dans l’éditeur', () => openPaneFolder(paneId, OpenTarget.Editor)),
      command('open-explorer', 'Ouvrir le dossier du pane actif dans l’explorateur', () => openPaneFolder(paneId, OpenTarget.Explorer)),
      command('copy-branch', 'Copier la branche Git du pane actif', () => copyPaneBranch(paneId)),
      command('collapse-files', 'Tout replier dans l’arbre des fichiers', () => useExplorerStore.getState().collapseUnder(activePane(tab).path)),
      ...fontSizeItems(),
      command('refresh-files', 'Actualiser l’arbre des fichiers', () => showAndRun(RightPanelView.Files, refreshFolders), 'F5 dans l’arbre'),
      ...(canSearchCommits() ? [command('search-commit', 'Rechercher un commit dans le graphe…', openCommitPicker)] : []),
      command('refresh-git', 'Actualiser la vue Git', () => showAndRun(RightPanelView.Git, refreshRepository), 'F5 dans la vue Git'),
    )
    const context = useHostStore.getState().contexts[paneId]
    if (context?.worktreeRoot) {
      const { path, name } = worktreeTarget(context.worktreeRoot)
      items.push(command('remove-worktree', `Supprimer ce worktree${SEPARATOR}${name}…`, () => requestWorktreeRemoval(path, context.branch ?? undefined)))
    }
    if (context?.branch) {
      const { branch } = context
      const { path } = activePane(tab)
      items.push(command('create-merge-request', `${createMergeRequestLabel(path, branch)}…`, () => openMergeRequestForm(path, branch), `depuis ${branch}`))
      const branchResult = useForgeStore.getState().branches[branchKey(path, branch)]
      branchResult?.items
        .filter(canEditMergeRequest)
        .forEach((item) => items.push(command(`edit-merge-request-${item.number}`, editMergeRequestLabel(item, branchResult.forge?.kind), () => openMergeRequestEditForm(path, item), item.title)))
    }
    if (!isLeaf(tab.tree)) {
      items.push(
        command('equalize-panes', 'Égaliser les panes de l’onglet', () => runCommand(Command.EqualizePanes), shortcutText(Command.EqualizePanes)),
        command('swap-pane-left', 'Échanger le pane actif avec son voisin de gauche', () => runCommand(Command.SwapPaneLeft), shortcutText(Command.SwapPaneLeft)),
        command('swap-pane-right', 'Échanger le pane actif avec son voisin de droite', () => runCommand(Command.SwapPaneRight), shortcutText(Command.SwapPaneRight)),
        command('swap-pane-up', 'Échanger le pane actif avec son voisin du haut', () => runCommand(Command.SwapPaneUp), shortcutText(Command.SwapPaneUp)),
        command('swap-pane-down', 'Échanger le pane actif avec son voisin du bas', () => runCommand(Command.SwapPaneDown), shortcutText(Command.SwapPaneDown)),
        command('move-pane-to-new-tab', 'Déplacer le pane actif dans un nouvel onglet', () => runCommand(Command.MovePaneToNewTab), shortcutText(Command.MovePaneToNewTab)),
      )
    }
    items.push(
      command('rename-tab', 'Renommer l’onglet', () => ui.startRenamingTab(tab.id)),
      command('duplicate-tab', 'Dupliquer l’onglet', () => duplicateTabKeepingLayout(tab.id)),
      command('tab-color', `Couleur de l’onglet…${SEPARATOR}${tab.name}`, () => runCommand(Command.TabColor), shortcutText(Command.TabColor)),
      command('close-tab', 'Fermer l’onglet', () => closeTabKeepingText(tab.id)),
    )
    if (tab.manual) {
      items.push(command('auto-name-tab', 'Reprendre le nom du dossier pour l’onglet', () => useSessionStore.getState().resetTabName(tab.id)))
    }
    if (workspace && workspace.tabs.length > 1) {
      items.push(command('close-other-tabs', 'Fermer les autres onglets', () => closeOtherTabsKeepingText(tab.id)))
      if (workspace.tabs.at(-1)?.id !== tab.id) {
        items.push(command('close-tabs-to-right', 'Fermer les onglets à droite', () => closeTabsToRightKeepingText(tab.id)))
      }
    }
    for (const target of workspace?.tabs.filter((candidate) => candidate.id !== tab.id) ?? []) {
      items.push(command(`${JOIN_TAB_PREFIX}${target.id}`, `Déplacer le pane actif vers l’onglet${SEPARATOR}${target.name}`, () => movePaneToTab(paneId, target.id)))
    }
    for (const other of session.workspaces.filter((candidate) => candidate.id !== workspace?.id)) {
      for (const target of other.tabs) {
        items.push(command(`${JOIN_TAB_PREFIX}${target.id}`, `Déplacer le pane actif vers l’onglet${SEPARATOR}${other.name} / ${target.name}`, () => movePaneToTab(paneId, target.id)))
      }
    }
    for (const target of session.workspaces.filter((candidate) => candidate.id !== workspace?.id)) {
      items.push(command(`${MOVE_TAB_PREFIX}${target.id}`, `Déplacer l’onglet vers${SEPARATOR}${distinctWorkspaceName(session.workspaces, target)}`, () => store.moveTab(tab.id, target.id)))
    }
    items.push(isDetachedWindow() ? command('attach-tab', 'Rattacher l’onglet actif à la fenêtre principale', () => void attachTab(tab.id)) : command('detach-tab', 'Détacher l’onglet actif dans une nouvelle fenêtre', () => void detachTab(tab.id)))
    const mergeTargets = tabMergeTargets(session, tab.id)
    if (mergeTargets.length > 0) {
      items.push(command('merge-tab', 'Fusionner l’onglet actif dans un autre onglet…', () => runCommand(Command.MergeTab), shortcutText(Command.MergeTab)))
    }
    for (const target of mergeTargets) {
      items.push(command(`${MERGE_TAB_PREFIX}${target.placement}-${target.tab.id}`, `Fusionner l’onglet actif dans l’onglet${SEPARATOR}${target.name}, ${target.placementLabel}`, () => mergeTabIntoTab(tab.id, target.tab.id, target.placement)))
    }
  }
  return items
}

const attentionItems = (session: Session): PaletteItem[] => {
  const { agents, since } = useAgentStore.getState()
  const now = Date.now()
  const waitingSince = (paneId: string): number => since[paneId] ?? now
  return longestWaitingFirst(waitingPanes(session, agents), since, now).map((pane) => ({
    id: `${ATTENTION_PREFIX}${pane.paneId}`,
    kind: PaletteKind.Attention,
    label: `Rejoindre${SEPARATOR}${pane.label}`,
    hint: `${waitedFor(now - waitingSince(pane.paneId))} · ${pane.detail}`,
    run: () => joinPane(pane.paneId),
  }))
}

const closedTabItems = (session: Session): PaletteItem[] =>
  session.closed
    .map((entry, position) => ({
      id: `closed-${position}-${entry.tab.id}`,
      kind: PaletteKind.Command,
      label: `Rouvrir l’onglet fermé${SEPARATOR}${entry.tab.name}`,
      hint: entry.workspaceName,
      run: () => restoreClosedTabAt(position),
    }))
    .reverse()

const paneHint = (pane: Pane, contexts: Record<string, GitContext>): string => {
  const branch = contexts[pane.id]?.branch
  return branch ? `${branch}${SEPARATOR}${pane.path}` : pane.path
}

const navigationItems = (session: Session): PaletteItem[] => {
  const { selectWorkspace, selectTab, selectPane } = useSessionStore.getState()
  const { contexts } = useHostStore.getState()
  const groupItems = session.groups.map((group) => ({
    id: `group-${group.id}`,
    kind: PaletteKind.Workspace,
    label: `Groupe${SEPARATOR}${group.name}`,
    run: () => {
      const current = useSessionStore.getState().session
      const first = current ? groupMembers(current, group.id)[0] : undefined
      if (first) {
        selectWorkspace(first.id)
      }
    },
  }))
  const workspaceItems = session.workspaces.flatMap((workspace) => [
    { id: `ws-${workspace.id}`, kind: PaletteKind.Workspace, label: `Workspace${SEPARATOR}${distinctWorkspaceName(session.workspaces, workspace)}`, hint: findGroup(session, workspace.group)?.name, run: () => selectWorkspace(workspace.id) },
    ...workspace.tabs.flatMap((tab) => [
      {
        id: `tab-${tab.id}`,
        kind: PaletteKind.Tab,
        label: `Onglet${SEPARATOR}${workspace.name} / ${distinctTabName(workspace, tab)}`,
        run: () => {
          selectWorkspace(workspace.id)
          selectTab(tab.id)
        },
      },
      ...panesOf(tab.tree).map((pane, index, panes) => ({
        id: `pane-${pane.id}`,
        kind: PaletteKind.Pane,
        label: `Pane${SEPARATOR}${workspace.name} / ${distinctTabName(workspace, tab)} / ${folderName(pane.path)} (${pane.shell})${panes.length > 1 ? `${SEPARATOR}${index + 1}/${panes.length}` : ''}`,
        hint: paneHint(pane, contexts),
        run: () => selectPane(pane.id),
      })),
    ]),
  ])
  return [...groupItems, ...workspaceItems]
}

const isOrphanFavorite = (session: Session, commandId: string): boolean => {
  if (commandId.startsWith(ATTENTION_PREFIX)) {
    return true
  }
  const tabPrefix = [JOIN_TAB_PREFIX, ...MERGE_TAB_PREFIXES].find((prefix) => commandId.startsWith(prefix))
  if (tabPrefix) {
    const tabId = commandId.slice(tabPrefix.length)
    return !session.workspaces.some((workspace) => workspace.tabs.some((tab) => tab.id === tabId))
  }
  const workspaceId = commandId.startsWith(MOVE_TAB_PREFIX) ? commandId.slice(MOVE_TAB_PREFIX.length) : null
  return workspaceId !== null && !session.workspaces.some((workspace) => workspace.id === workspaceId) && !session.closed.some((entry) => entry.workspaceId === workspaceId)
}

export const toggleFavoriteCommand = (commandId: string): string | null => {
  const { session, toggleFavorite, setFavorites } = useSessionStore.getState()
  if (!session) {
    return null
  }
  const kept = session.favorites.filter((candidate) => !isOrphanFavorite(session, candidate))
  if (!kept.includes(commandId) && kept.length >= FAVORITES_MAX) {
    return FAVORITES_FULL_NOTICE
  }
  if (kept.length !== session.favorites.length) {
    setFavorites(kept)
  }
  toggleFavorite(commandId)
  return null
}

export const buildPaletteItems = (session: Session, shells: ShellProfile[]): PaletteItem[] => {
  const commands = commandItems(session, shells).map((item) => ({ ...item, favorite: session.favorites.includes(item.id) }))
  const favorites = commands.filter((item) => item.favorite)
  const others = commands.filter((item) => !item.favorite)
  return [...attentionItems(session), ...favorites, ...others, ...closedTabItems(session), ...navigationItems(session)]
}

