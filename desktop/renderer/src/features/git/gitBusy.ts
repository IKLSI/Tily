import type { GitWebMessage } from '../../bridge/gitMessages'

export const busyRefsOf = (message: GitWebMessage): string[] => {
  switch (message.type) {
    case 'git.branchDelete':
    case 'git.branchRename':
    case 'git.tagDelete':
    case 'git.tagPush':
      return [message.name]
    case 'git.switch':
    case 'git.merge':
    case 'git.rebase':
    case 'git.remoteBranchDelete':
      return [message.reference]
    case 'git.pushBranch':
      return [message.branch]
    case 'git.refsDelete':
      return [...message.branches, ...message.remoteBranches, ...message.tags, ...message.stashes]
    default:
      return []
  }
}
