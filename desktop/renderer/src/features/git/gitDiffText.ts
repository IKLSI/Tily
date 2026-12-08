import { type GitDiff } from '../../bridge/gitMessages'
import { copyToClipboard } from '../../stores/clipboard'

type CopyableDiff = GitDiff & { patch: string }

export const canCopyDiff = (diff: GitDiff | null): diff is CopyableDiff => Boolean(diff?.patch)

export const copyDiffTip = (diff: GitDiff | null): string => {
  if (canCopyDiff(diff)) {
    return 'Copier le diff'
  }
  if (diff?.truncated) {
    return 'Diff tronqué à l’affichage : copie impossible'
  }
  return diff && !diff.binary && diff.hunks.length > 0 ? 'Fichier hors UTF-8 : le diff copié ne s’appliquerait pas' : 'Aucun diff texte à copier'
}

export const copyDiff = (diff: GitDiff | null): void => {
  if (!canCopyDiff(diff)) {
    return
  }
  copyToClipboard(diff.patch)
}
