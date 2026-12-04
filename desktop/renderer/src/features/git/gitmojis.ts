export interface Gitmoji {
  emoji: string
  label: string
}

export const GITMOJIS: Gitmoji[] = [
  { emoji: '✨', label: 'Nouvelle fonctionnalité' },
  { emoji: '🐛', label: 'Correction de bug' },
  { emoji: '🩹', label: 'Correction mineure' },
  { emoji: '🚑️', label: 'Correctif urgent' },
  { emoji: '♻️', label: 'Refactorisation' },
  { emoji: '⚡️', label: 'Performance' },
  { emoji: '💄', label: 'Interface et styles' },
  { emoji: '📝', label: 'Documentation' },
  { emoji: '✅', label: 'Tests' },
  { emoji: '🔧', label: 'Configuration' },
  { emoji: '🧹', label: 'Nettoyage' },
  { emoji: '🔥', label: 'Suppression de code ou de fichiers' },
  { emoji: '🚚', label: 'Déplacement ou renommage' },
  { emoji: '🎨', label: 'Structure ou format du code' },
  { emoji: '🏷️', label: 'Types' },
  { emoji: '💡', label: 'Commentaires' },
  { emoji: '⬆️', label: 'Mise à jour des dépendances' },
  { emoji: '➕', label: 'Ajout d’une dépendance' },
  { emoji: '➖', label: 'Retrait d’une dépendance' },
  { emoji: '📦️', label: 'Build et paquets' },
  { emoji: '👷', label: 'Intégration continue' },
  { emoji: '🔒️', label: 'Sécurité' },
  { emoji: '♿️', label: 'Accessibilité' },
  { emoji: '🌐', label: 'Internationalisation' },
  { emoji: '🗃️', label: 'Base de données' },
  { emoji: '💥', label: 'Changement majeur' },
  { emoji: '🚧', label: 'Travail en cours' },
  { emoji: '⏪️', label: 'Annulation d’un commit' },
  { emoji: '🔀', label: 'Fusion' },
  { emoji: '🔖', label: 'Version' },
  { emoji: '🚀', label: 'Déploiement' },
  { emoji: '🎉', label: 'Début du projet' },
]

export const withGitmoji = (message: string, emoji: string): string => {
  const known = GITMOJIS.find((gitmoji) => message.startsWith(`${gitmoji.emoji} `))
  const rest = known ? message.slice(known.emoji.length + 1) : message
  return `${emoji} ${rest}`
}
