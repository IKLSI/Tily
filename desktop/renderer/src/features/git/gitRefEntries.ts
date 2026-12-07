import type { GitBranch, GitRemoteBranch, GitState, GitStash, GitTag } from '../../bridge/gitMessages'
import type { Worktree } from '../../bridge/worktreeMessages'
import type { ActionMenuItem } from '../../components/ActionMenu'
import { folderName } from '../../model/session'
import { openWorktree } from '../worktrees/worktreeActions'
import { visibleBranches, type GitBranchFolder } from './gitBranchTree'
import { branchMenu, remoteBranchMenu, stashMenu, tagMenu, worktreeMenu } from './gitMenus'
import { activateBranch, activateRemote } from './gitRefActions'
import { GitRefScope, refKey } from './gitRefSelection'
import { revealCommit } from './gitRequests'

export interface GitRefEntry {
  sha?: string
  label: string
  activate: () => void
  items: () => ActionMenuItem[]
}

interface GitRemoteGroup {
  remote: string
  count: number
  tree: GitBranchFolder<GitRemoteBranch>
}

export interface GitRefsLayout {
  collapsed: Record<string, boolean>
  openFolders: Record<string, boolean>
  pinned: GitBranch[]
  localTree: GitBranchFolder<GitBranch>
  groups: GitRemoteGroup[]
}

export const localKey = (branch: GitBranch): string => refKey(GitRefScope.Local, branch.name)
export const remoteKey = (branch: GitRemoteBranch): string => refKey(GitRefScope.Remote, branch.name)
export const tagKey = (tag: GitTag): string => refKey(GitRefScope.Tags, tag.name)
export const stashKey = (stash: GitStash): string => refKey(GitRefScope.Stashes, stash.sha)
export const worktreeKey = (worktree: Worktree): string => refKey(GitRefScope.Worktrees, worktree.path)
export const groupKey = (remote: string): string => `${GitRefScope.Remote}:${remote}`
export const folderKey = (scope: string, path: string): string => `${scope}/${path}`

export const refEntries = (state: GitState): Map<string, GitRefEntry> =>
  new Map<string, GitRefEntry>([
    ...state.branches.map((branch): [string, GitRefEntry] => [localKey(branch), { sha: branch.sha, label: `Actions de ${branch.name}`, activate: () => activateBranch(branch), items: () => branchMenu(branch, state) }]),
    ...state.remoteBranches.map((branch): [string, GitRefEntry] => [remoteKey(branch), { sha: branch.sha, label: `Actions de ${branch.name}`, activate: () => activateRemote(branch), items: () => remoteBranchMenu(branch, state) }]),
    ...state.tags.map((tag): [string, GitRefEntry] => [tagKey(tag), { sha: tag.sha, label: `Actions du tag ${tag.name}`, activate: () => revealCommit(tag.sha), items: () => tagMenu(tag, state) }]),
    ...state.stashes.map((stash): [string, GitRefEntry] => [stashKey(stash), { sha: stash.sha, label: 'Actions du stash', activate: () => revealCommit(stash.sha), items: () => stashMenu(stash, state) }]),
    ...state.worktrees.map((worktree): [string, GitRefEntry] => [worktreeKey(worktree), { sha: worktree.head, label: `Actions du worktree ${folderName(worktree.path)}`, activate: () => openWorktree(worktree.path), items: () => worktreeMenu(worktree) }]),
  ])

export const visibleRefKeys = (state: GitState, { collapsed, openFolders, pinned, localTree, groups }: GitRefsLayout): string[] => {
  const isCollapsed = (scope: string) => (path: string) => !openFolders[folderKey(scope, path)]
  const groupOpen = (remote: string) => groups.length === 1 || !collapsed[groupKey(remote)]
  return [
    ...(collapsed[GitRefScope.Local] ? [] : [...pinned.map(localKey), ...visibleBranches(localTree, isCollapsed(GitRefScope.Local)).map(localKey)]),
    ...(collapsed[GitRefScope.Remote] ? [] : groups.flatMap((group) => (groupOpen(group.remote) ? visibleBranches(group.tree, isCollapsed(groupKey(group.remote))).map(remoteKey) : []))),
    ...(collapsed[GitRefScope.Tags] ? [] : state.tags.map(tagKey)),
    ...(collapsed[GitRefScope.Stashes] ? [] : state.stashes.map(stashKey)),
    ...(collapsed[GitRefScope.Worktrees] ? [] : state.worktrees.map(worktreeKey)),
  ]
}
