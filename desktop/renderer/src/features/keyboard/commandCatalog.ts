import { Command } from './commands'

export interface CommandEntry {
  command: Command
  label: string
  hint?: string
}

interface CommandGroup {
  title: string
  entries: CommandEntry[]
}

export const COMMAND_GROUPS: CommandGroup[] = [
  {
    title: 'Général',
    entries: [
      { command: Command.Palette, label: 'Ouvrir la palette', hint: 'palette' },
      { command: Command.Settings, label: 'Paramètres', hint: 'paramètres' },
      { command: Command.AppearanceSettings, label: 'Couleur de Tily', hint: 'couleur de Tily' },
      { command: Command.ReleaseNotes, label: 'Notes de version', hint: 'notes de version' },
      { command: Command.Projects, label: 'Ouvrir un projet', hint: 'projet' },
      { command: Command.OpenFile, label: 'Ouvrir un fichier', hint: 'fichier du projet' },
      { command: Command.SearchProject, label: 'Rechercher dans les fichiers', hint: 'recherche de contenu du projet' },
      { command: Command.FontLarger, label: 'Agrandir le texte', hint: 'texte plus grand' },
      { command: Command.FontSmaller, label: 'Réduire le texte', hint: 'texte plus petit' },
      { command: Command.FontDefault, label: 'Taille du texte par défaut', hint: 'taille du texte par défaut' },
      { command: Command.SettingsExport, label: 'Exporter préférences', hint: 'exporter les préférences' },
      { command: Command.SettingsImport, label: 'Importer préférences', hint: 'importer les préférences' },
    ],
  },
  {
    title: 'Workspaces',
    entries: [
      { command: Command.NewWorkspace, label: 'Nouveau workspace', hint: 'workspace' },
      { command: Command.ToggleSidebar, label: 'Basculer les workspaces', hint: 'workspaces' },
      { command: Command.FocusSidebar, label: 'Aller aux workspaces', hint: 'panneau des workspaces' },
      { command: Command.RenameWorkspace, label: 'Renommer le workspace', hint: 'renommer le workspace' },
      { command: Command.WorkspaceColor, label: 'Couleur du workspace', hint: 'couleur du workspace' },
      { command: Command.MoveWorkspaceUp, label: 'Monter le workspace', hint: 'monter le workspace' },
      { command: Command.MoveWorkspaceDown, label: 'Descendre le workspace', hint: 'descendre le workspace' },
      { command: Command.CloseWorkspace, label: 'Fermer le workspace', hint: 'fermer le workspace' },
      { command: Command.SortWorkspaces, label: 'Trier par ordre alphabétique', hint: 'trier' },
      { command: Command.ToggleWorkspaceFolding, label: 'Tout replier / déplier', hint: 'tout replier / déplier' },
    ],
  },
  {
    title: 'Onglets',
    entries: [
      { command: Command.NewTab, label: 'Nouvel onglet', hint: 'onglet' },
      { command: Command.NewClaudeTab, label: 'Nouvel onglet Claude Code', hint: 'onglet Claude Code' },
      { command: Command.NextTab, label: 'Onglet suivant', hint: 'onglet suivant' },
      { command: Command.PreviousTab, label: 'Onglet précédent', hint: 'onglet précédent' },
      { command: Command.MoveTabLeft, label: 'Onglet vers la gauche', hint: 'onglet vers la gauche' },
      { command: Command.MoveTabRight, label: 'Onglet vers la droite', hint: 'onglet vers la droite' },
      { command: Command.RestoreTab, label: 'Rouvrir l’onglet fermé', hint: 'rouvrir' },
      { command: Command.RenameTab, label: 'Renommer l’onglet', hint: 'renommer l’onglet' },
      { command: Command.AutoNameTab, label: 'Nom d’après le dossier', hint: 'nom du dossier' },
      { command: Command.DuplicateTab, label: 'Dupliquer l’onglet', hint: 'dupliquer l’onglet' },
      { command: Command.MergeTab, label: 'Fusionner dans un onglet', hint: 'fusionner l’onglet' },
      { command: Command.TabColor, label: 'Couleur de l’onglet', hint: 'couleur de l’onglet' },
      { command: Command.CloseTab, label: 'Fermer l’onglet', hint: 'fermer l’onglet' },
      { command: Command.CloseOtherTabs, label: 'Fermer les autres onglets', hint: 'fermer les autres onglets' },
      { command: Command.CloseTabsToRight, label: 'Fermer onglets à droite', hint: 'fermer les onglets à droite' },
    ],
  },
  {
    title: 'Panes',
    entries: [
      { command: Command.SplitSideBySide, label: 'Split côte à côte', hint: 'côte à côte' },
      { command: Command.SplitTopBottom, label: 'Split haut / bas', hint: 'haut / bas' },
      { command: Command.ClosePane, label: 'Fermer le pane actif', hint: 'fermer le pane' },
      { command: Command.TogglePaneZoom, label: 'Agrandir / réduire le pane', hint: 'agrandir / réduire le pane' },
      { command: Command.EqualizePanes, label: 'Égaliser les panes', hint: 'égaliser les panes' },
      { command: Command.MovePaneToNewTab, label: 'Pane dans un nouvel onglet', hint: 'pane dans un nouvel onglet' },
      { command: Command.FocusPaneLeft, label: 'Aller au pane de gauche', hint: 'pane de gauche' },
      { command: Command.FocusPaneRight, label: 'Aller au pane de droite', hint: 'pane de droite' },
      { command: Command.FocusPaneUp, label: 'Aller au pane du haut', hint: 'pane du haut' },
      { command: Command.FocusPaneDown, label: 'Aller au pane du bas', hint: 'pane du bas' },
      { command: Command.SwapPaneLeft, label: 'Échanger avec la gauche', hint: 'échanger à gauche' },
      { command: Command.SwapPaneRight, label: 'Échanger avec la droite', hint: 'échanger à droite' },
      { command: Command.SwapPaneUp, label: 'Échanger avec le haut', hint: 'échanger en haut' },
      { command: Command.SwapPaneDown, label: 'Échanger avec le bas', hint: 'échanger en bas' },
      { command: Command.JoinWaitingAgent, label: 'Agent en attente suivant', hint: 'agent en attente' },
    ],
  },
  {
    title: 'Terminal du pane actif',
    entries: [
      { command: Command.PreviousCommand, label: 'Commande précédente', hint: 'commande précédente' },
      { command: Command.NextCommand, label: 'Commande suivante', hint: 'commande suivante' },
      { command: Command.SearchTerminal, label: 'Rechercher dans le terminal', hint: 'rechercher' },
      { command: Command.SearchTerminals, label: 'Chercher dans les terminaux', hint: 'rechercher dans tous les terminaux' },
      { command: Command.CopyPath, label: 'Copier le chemin du pane', hint: 'copier le chemin' },
      { command: Command.CopyBranch, label: 'Copier la branche Git', hint: 'copier la branche' },
      { command: Command.CopyLastOutput, label: 'Copier la dernière sortie', hint: 'copier la dernière sortie' },
      { command: Command.ClearScrollback, label: 'Effacer le défilement', hint: 'effacer l’historique' },
      { command: Command.OpenEditor, label: 'Ouvrir dans l’éditeur', hint: 'dossier dans l’éditeur' },
      { command: Command.OpenExplorer, label: 'Ouvrir dans l’explorateur', hint: 'dossier dans l’explorateur' },
    ],
  },
  {
    title: 'Navigateur',
    entries: [
      { command: Command.OpenBrowser, label: 'Navigateur côte à côte', hint: 'navigateur' },
      { command: Command.BrowserBelow, label: 'Navigateur en dessous', hint: 'navigateur en dessous' },
      { command: Command.BrowserTab, label: 'Navigateur en nouvel onglet', hint: 'navigateur en onglet' },
    ],
  },
  {
    title: 'Panneaux, Git et worktrees',
    entries: [
      { command: Command.ToggleExplorer, label: 'Basculer les fichiers', hint: 'fichiers' },
      { command: Command.ToggleGit, label: 'Afficher / masquer Git', hint: 'git' },
      { command: Command.ToggleNotes, label: 'Basculer les notes', hint: 'notes' },
      { command: Command.CollapseFiles, label: 'Replier l’arbre des fichiers', hint: 'tout replier' },
      { command: Command.RefreshFiles, label: 'Actualiser les fichiers', hint: 'actualiser les fichiers' },
      { command: Command.RefreshGit, label: 'Actualiser la vue Git', hint: 'actualiser Git' },
      { command: Command.SearchCommit, label: 'Chercher un commit', hint: 'rechercher un commit' },
      { command: Command.CreateWorktree, label: 'Créer un worktree', hint: 'worktree' },
      { command: Command.CloneRepository, label: 'Cloner un dépôt', hint: 'cloner git clone' },
      { command: Command.OpenWorktree, label: 'Ouvrir un worktree', hint: 'ouvrir un worktree' },
      { command: Command.RemoveWorktree, label: 'Supprimer le worktree', hint: 'supprimer le worktree' },
    ],
  },
]

export const COMMAND_ENTRIES: CommandEntry[] = COMMAND_GROUPS.flatMap((group) => group.entries)
