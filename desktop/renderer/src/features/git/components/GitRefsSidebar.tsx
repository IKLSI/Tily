import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { GitRefKind, type GitBranch, type GitRemoteBranch, type GitState, type GitStash, type GitTag } from '../../../bridge/gitMessages'
import type { Worktree } from '../../../bridge/worktreeMessages'
import { branchTree, splitPinnedBranches, type GitBranchFolder } from '../gitBranchTree'
import { shortSha } from '../gitLabels'
import { worktreeOfBranch } from '../gitMenus'
import { folderName } from '../../../model/session'
import { openWorktreeDialog, requestWorktreeRemoval } from '../../worktrees/worktreeActions'
import { sameFolder } from '../../../model/paths'
import { promptNewBranch, promptNewTag, promptStash } from '../gitRefActions'
import { folderKey, groupKey, localKey, refEntries, remoteKey, stashKey, tagKey, visibleRefKeys, worktreeKey } from '../gitRefEntries'
import { applyRefSelection, deleteSelectedRefs, GitRefScope, refKey, refMenu, selectAllRefs } from '../gitRefSelection'
import { openGitMenu, revealCommit } from '../gitRequests'
import { GitSelectMode, type GitRefHandlers } from '../gitRows'
import { useGitStore } from '../gitStore'
import { GitRefFolder } from './GitRefFolder'
import { GitRefRow } from './GitRefRow'
import { GitSection } from './GitSection'
import { GitSectionButton } from './GitSectionButton'
import { IconName } from '../../../components/iconName'

interface GitRefsSidebarProps {
  state: GitState
  width: number
}

const LOCAL = GitRefScope.Local
const REMOTE = GitRefScope.Remote
const TAGS = GitRefScope.Tags
const STASHES = GitRefScope.Stashes
const WORKTREES = GitRefScope.Worktrees
const ROW_SELECTOR = '[data-git-row]'
const INITIALLY_COLLAPSED: Record<string, boolean> = { [REMOTE]: true, [TAGS]: true, [STASHES]: true, [WORKTREES]: true }

const rowsIn = (container: HTMLElement | null): HTMLElement[] => Array.from(container?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? [])

const branchTip = (branch: GitBranch): string => {
  if (branch.gone) {
    return `${branch.name} : la branche distante suivie ${branch.upstream ?? ''} a été supprimée`
  }
  const tracking = branch.upstream ? `suit ${branch.upstream}` : 'aucune branche distante suivie'
  return `${branch.name} · ${tracking}`
}

const worktreeMeta = (worktree: Worktree): string => [worktree.branch ?? 'détachée', worktree.locked && 'verrouillé', worktree.prunable && 'prunable'].filter(Boolean).join(' · ')

const worktreeTip = (worktree: Worktree): string =>
  [worktree.isMain ? 'Dépôt principal' : 'Worktree', worktree.path, worktree.branch ? `branche ${worktree.branch}` : 'HEAD détachée'].join(' · ')

export function GitRefsSidebar({ state, width }: GitRefsSidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(INITIALLY_COLLAPSED)
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({})
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const selection = useGitStore((store) => store.refSelection.keys)
  const containerRef = useRef<HTMLDivElement>(null)
  const { pinned, localTree } = useMemo(() => {
    const split = splitPinnedBranches(state.branches)
    return { pinned: split.pinned, localTree: branchTree(split.others, (branch) => branch.name) }
  }, [state.branches])
  const groups = useMemo(
    () =>
      state.remotes.map((remote) => {
        const branches = state.remoteBranches.filter((branch) => branch.remote === remote)
        return { remote, count: branches.length, tree: branchTree(branches, (branch) => branch.branch) }
      }),
    [state.remotes, state.remoteBranches],
  )
  const singleRemote = groups.length === 1 ? groups[0] : undefined
  const keys = useMemo(() => visibleRefKeys(state, { collapsed, openFolders, pinned, localTree, groups }), [state, collapsed, openFolders, pinned, localTree, groups])
  const entries = useMemo(() => refEntries(state), [state])
  const handlers: GitRefHandlers = useMemo(
    () => ({
      focus: setFocusKey,
      select: (key, mode) => {
        applyRefSelection(keys, key, mode)
        const sha = entries.get(key)?.sha
        if (mode === GitSelectMode.Replace && sha) {
          revealCommit(sha)
        }
      },
      activate: (key) => entries.get(key)?.activate(),
      menu: (key, x, y) => {
        const entry = entries.get(key)
        if (entry) {
          openGitMenu({ x, y, ...refMenu(key, { label: entry.label, items: entry.items() }), restoreFocus: () => rowsIn(containerRef.current).find((row) => row.dataset.gitRow === key)?.focus() })
        }
      },
    }),
    [keys, entries],
  )
  const focusable = keys.find((key) => key === focusKey) ?? keys[0]
  const clean = state.stagedTotal + state.unstagedTotal === 0

  const toggle = (section: string) => () => setCollapsed((current) => ({ ...current, [section]: !current[section] }))
  const toggleFolder = (key: string) => () => setOpenFolders((current) => ({ ...current, [key]: !current[key] }))
  const moveFocus = (all: HTMLElement[], position: number, extend: boolean) => {
    const target = all[Math.min(Math.max(position, 0), all.length - 1)]
    const key = target?.dataset.gitRow
    setFocusKey(key ?? null)
    target?.focus()
    if (key) {
      applyRefSelection(keys, key, extend ? GitSelectMode.Range : GitSelectMode.Replace)
    }
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const all = rowsIn(containerRef.current)
    const index = all.indexOf(event.target as HTMLElement)
    const current = all[index]?.dataset.gitRow
    const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: all.length - 1 }
    const destination = moves[event.key]
    if (!current) {
      return
    }
    if (event.ctrlKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
      selectAllRefs(keys, current)
    } else if (event.key === 'Delete' && current.startsWith(refKey(WORKTREES, ''))) {
      const worktree = state.worktrees.find((candidate) => worktreeKey(candidate) === current)
      if (worktree && !worktree.isMain) {
        requestWorktreeRemoval(worktree.path, worktree.branch)
      }
    } else if (event.key === 'Delete') {
      deleteSelectedRefs(current)
    } else if (destination !== undefined) {
      moveFocus(all, destination, event.shiftKey)
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }
  const handleNewBranch = () => promptNewBranch()
  const handleNewTag = () => promptNewTag()
  const handleNewWorktree = () => openWorktreeDialog(state.root)
  const rowState = (key: string) => ({ rowKey: key, selected: selection.has(key), focusable: key === focusable, handlers })

  const renderBranch = (branch: GitBranch, label: string, depth: number) => {
    const key = localKey(branch)
    const worktree = worktreeOfBranch(branch.name, state)
    const linked = worktree && !branch.current ? worktree : undefined
    return (
      <GitRefRow
        key={key}
        {...rowState(key)}
        name={label}
        depth={depth}
        meta={branch.gone ? 'supprimée' : undefined}
        ahead={branch.ahead}
        behind={branch.behind}
        metaIcon={linked ? IconName.Worktree : undefined}
        metaTip={linked ? `Checkout dans le worktree ${linked.path}` : branch.upstream ? `↑ à push, ↓ à pull depuis ${branch.upstream}` : undefined}
        tip={branchTip(branch)}
        current={branch.current}
        dropKind={GitRefKind.Branch}
        refName={branch.name}
      />
    )
  }
  const renderRemoteBranch = (branch: GitRemoteBranch, label: string, depth: number) => (
    <GitRefRow key={remoteKey(branch)} {...rowState(remoteKey(branch))} name={label} tip={branch.name} depth={depth} dropKind={GitRefKind.Remote} refName={branch.name} />
  )
  const renderTree = <T,>(folder: GitBranchFolder<T>, scope: string, depth: number, renderLeaf: (item: T, label: string, depth: number) => ReactNode): ReactNode[] => [
    ...folder.folders.map((child) => {
      const key = folderKey(scope, child.path)
      return (
        <div key={key} className="flex flex-col">
          <GitRefFolder name={child.name} path={child.path} count={child.count} depth={depth} expanded={openFolders[key] === true} onToggle={toggleFolder(key)} />
          {openFolders[key] && renderTree(child, scope, depth + 1, renderLeaf)}
        </div>
      )
    }),
    ...folder.leaves.map((leaf) => renderLeaf(leaf.item, leaf.label, depth)),
  ]
  const renderTag = (tag: GitTag) => <GitRefRow key={tagKey(tag)} {...rowState(tagKey(tag))} name={tag.name} meta={shortSha(tag.sha)} refName={tag.name} tip={`Tag ${tag.name}`} />
  const renderStash = (stash: GitStash) => <GitRefRow key={stashKey(stash)} {...rowState(stashKey(stash))} name={stash.message} meta={`stash@{${stash.index}}`} tip={stash.message} refName={stash.sha} />
  const renderWorktree = (worktree: Worktree) => (
    <GitRefRow key={worktreeKey(worktree)} {...rowState(worktreeKey(worktree))} name={folderName(worktree.path)} meta={worktreeMeta(worktree)} tip={worktreeTip(worktree)} current={sameFolder(state.root, worktree.path)} />
  )

  return (
    <div ref={containerRef} role="listbox" aria-label="Branches, tags et stash" aria-multiselectable="true" className="min-h-0 shrink-0 overflow-x-hidden overflow-y-auto py-[4px]" style={{ width }} onKeyDown={handleKeyDown}>
      <GitSection title="Locales" count={state.branches.length} expanded={!collapsed[LOCAL]} onToggle={toggle(LOCAL)} actions={<GitSectionButton icon={IconName.Plus} label="Nouvelle branche depuis HEAD" disabled={state.head.unborn} onClick={handleNewBranch} />}>
        {pinned.map((branch) => renderBranch(branch, branch.name, 0))}
        {renderTree(localTree, LOCAL, 0, renderBranch)}
      </GitSection>
      {state.remoteBranches.length > 0 && (
        <GitSection title="Distantes" count={state.remoteBranches.length} tip={singleRemote?.remote} expanded={!collapsed[REMOTE]} onToggle={toggle(REMOTE)}>
          {singleRemote
            ? renderTree(singleRemote.tree, groupKey(singleRemote.remote), 0, renderRemoteBranch)
            : groups
                .filter((group) => group.count > 0)
                .map((group) => (
                  <GitSection key={group.remote} title={group.remote} count={group.count} nested expanded={!collapsed[groupKey(group.remote)]} onToggle={toggle(groupKey(group.remote))}>
                    {renderTree(group.tree, groupKey(group.remote), 1, renderRemoteBranch)}
                  </GitSection>
                ))}
        </GitSection>
      )}
      {state.tags.length > 0 && (
        <GitSection title="Tags" count={state.tags.length} expanded={!collapsed[TAGS]} onToggle={toggle(TAGS)} actions={<GitSectionButton icon={IconName.Plus} label="Nouveau tag sur HEAD" disabled={state.head.unborn} onClick={handleNewTag} />}>
          {state.tags.map(renderTag)}
        </GitSection>
      )}
      {state.stashes.length > 0 && (
        <GitSection title="Stash" count={state.stashes.length} expanded={!collapsed[STASHES]} onToggle={toggle(STASHES)} actions={<GitSectionButton icon={IconName.Stash} label={clean ? 'Aucune modification à stash' : 'Stash des modifications'} disabled={clean} onClick={promptStash} />}>
          {state.stashes.map(renderStash)}
        </GitSection>
      )}
      {state.worktrees.length > 0 && (
        <GitSection title="Worktrees" count={state.worktrees.length} expanded={!collapsed[WORKTREES]} onToggle={toggle(WORKTREES)} actions={<GitSectionButton icon={IconName.Plus} label="Créer un worktree (Leader puis N)" onClick={handleNewWorktree} />}>
          {state.worktrees.map(renderWorktree)}
        </GitSection>
      )}
    </div>
  )
}
