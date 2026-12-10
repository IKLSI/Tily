import { memo, type MouseEvent } from 'react'
import type { GitCommit } from '../../../bridge/gitMessages'
import { authorColor } from '../authorAvatar'
import { fullDate, initials, relativeDate, shortSha } from '../gitLabels'
import type { GitGraphLayout } from '../../../model/session'
import { GitAvatar } from './GitAvatar'
import { GitGraphCell } from './GitGraphCell'
import { GitNodeKind, GRAPH_ROW_HEIGHT, graphRowId, ROW_FOCUS_OUTLINE, type GitGraphRowHandlers } from './gitGraphStyles'
import { GitRefLabels } from './GitRefLabels'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'

interface GitGraphRowProps {
  commit: GitCommit
  index: number
  selected: boolean
  head: boolean
  layout: GitGraphLayout
  remotes: string[]
  handlers: GitGraphRowHandlers
}

const nodeKind = (commit: GitCommit): GitNodeKind => {
  if (commit.stash) {
    return GitNodeKind.Stash
  }
  return commit.parents.length > 1 ? GitNodeKind.Merge : GitNodeKind.Commit
}

const subjectTone = (commit: GitCommit, head: boolean): string => {
  if (head) {
    return 'font-semibold text-tily-ink'
  }
  return commit.stash || commit.parents.length > 1 ? 'text-tily-muted' : 'text-tily-ink-soft'
}

export const GitGraphRow = memo(function GitGraphRow({ commit, index, selected, head, layout, remotes, handlers }: GitGraphRowProps) {
  const handleClick = () => handlers.select(commit)
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    handlers.openMenu(commit, event.clientX, event.clientY)
  }

  return (
    <div
      id={graphRowId(commit.sha)}
      role="option"
      aria-selected={selected}
      className={`absolute inset-x-0 flex items-center text-tily-sm select-none ${selected ? `bg-tily-green-soft ${ROW_FOCUS_OUTLINE}` : 'hover:bg-tily-green-hover'}`}
      style={{ top: index * GRAPH_ROW_HEIGHT, height: GRAPH_ROW_HEIGHT }}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      <GitRefLabels refs={commit.refs} color={commit.graph.color} width={layout.labelsWidth} remotes={remotes} handlers={handlers} />
      <GitGraphCell graph={commit.graph} width={layout.graphWidth} node={nodeKind(commit)} avatar={{ initials: initials(commit.author), color: authorColor(commit.email) }} head={head} labelled={commit.refs.length > 0} />
      <div className="flex min-w-0 flex-1 items-center gap-[8px] self-stretch overflow-hidden pr-[8px] pl-[11px]">
        {commit.stash && <Icon name={IconName.Stash} className="shrink-0 text-tily-muted" />}
        <span className={`min-w-0 truncate ${subjectTone(commit, head)}`} data-tip={`${shortSha(commit.sha)} · ${commit.subject}`}>
          {commit.subject}
        </span>
        {commit.pushable && (
          <span className="shrink-0 text-tily-muted" data-tip="Pas encore poussé">
            <Icon name={IconName.Push} size={12} />
          </span>
        )}
      </div>
      {layout.authorShown && (
        <span className="flex shrink-0 items-center gap-[6px] px-[8px] text-tily-ink-soft" style={{ width: layout.authorWidth }} data-tip={commit.email}>
          <GitAvatar author={commit.author} email={commit.email} size={18} />
          <span className="min-w-0 truncate">{commit.author}</span>
        </span>
      )}
      {layout.dateShown && (
        <span className="shrink-0 truncate px-[8px] text-tily-ink-soft tabular-nums" style={{ width: layout.dateWidth }} data-tip={`${fullDate(commit.date)} (${relativeDate(commit.date)})`}>
          {relativeDate(commit.date, true)}
        </span>
      )}
    </div>
  )
})
