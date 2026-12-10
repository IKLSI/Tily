import { useState, type KeyboardEvent, type ReactNode } from 'react'
import type { GitCommitDetails, GitFileChange } from '../../../bridge/gitMessages'
import { CHANGE_CLASSES, CHANGE_LABELS, CHANGE_LETTERS, fileFolder, fileName, fullDate, plural, shortSha } from '../gitLabels'
import { revealCommit, showCommitFile } from '../gitRequests'
import { FileTreeRowKind, fileTotals, fileTreeRows } from '../gitFileTree'
import { GitFileView, useGitFileViewStore } from '../gitFileViewStore'
import { GitAvatar } from './GitAvatar'
import { GitFileStats } from './GitFileStats'
import { GitFileViewToggle } from './GitFileViewToggle'
import { copyToClipboard } from '../../../stores/clipboard'
import type { GitFileTarget } from '../gitStore'
import { SECTION_TITLE } from '../../right-panel/components/rightPanelStyles'

interface GitCommitSummaryProps {
  details: GitCommitDetails | null
  error: string | null
  selected: GitFileTarget | null
  stash: boolean
  heading: ReactNode
  actions: ReactNode
}

const CARD = 'mx-[8px] mt-[8px] flex shrink-0 flex-col gap-[6px] rounded-tily border border-tily-line bg-tily-panel px-[12px] py-[10px]'

const subjectOf = (message: string): string => message.split('\n')[0] ?? ''

const bodyOf = (message: string): string => message.split('\n').slice(1).join('\n').trim()

export function GitCommitSummary({ details, error, selected, stash, heading, actions }: GitCommitSummaryProps) {
  const [focusPath, setFocusPath] = useState<string | null>(null)
  const view = useGitFileViewStore((store) => store.view)
  if (!details) {
    return (
      <div className={CARD}>
        {heading}
        <p className={`text-tily-sm ${error ? 'text-tily-error' : 'text-tily-muted italic'}`}>{error ?? 'Lecture du commit…'}</p>
      </div>
    )
  }
  const body = bodyOf(details.message)
  const focusable = details.files.find((change) => change.path === focusPath)?.path ?? details.files.find((change) => change.path === selected?.path)?.path ?? details.files[0]?.path
  const handleCopySha = () => copyToClipboard(details.sha)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-git-row]'))
    const index = buttons.indexOf(event.target as HTMLElement)
    const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 }
    const destination = moves[event.key]
    if (destination === undefined || index < 0) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const target = buttons[Math.min(Math.max(destination, 0), buttons.length - 1)]
    setFocusPath(target?.dataset.gitRow ?? null)
    target?.focus()
  }
  const renderFile = (change: GitFileChange, depth = 0) => {
    const isSelected = selected?.path === change.path
    const handleSelect = () => {
      setFocusPath(change.path)
      showCommitFile(details.sha, change)
    }
    return (
      <button
        key={change.path}
        type="button"
        role="option"
        aria-selected={isSelected}
        data-git-row={change.path}
        tabIndex={change.path === focusable ? 0 : -1}
        style={{ paddingLeft: 12 + depth * 14 }}
        className={`flex h-[24px] w-full shrink-0 cursor-pointer items-center gap-[6px] pr-[12px] text-left text-tily-sm ${isSelected ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-ink-soft hover:bg-tily-green-hover hover:text-tily-ink'}`}
        onClick={handleSelect}
      >
        <span className="flex min-w-0 flex-1 items-baseline gap-[6px]">
          <span className={`w-[12px] shrink-0 text-center text-tily-xs font-semibold ${CHANGE_CLASSES[change.kind]}`} data-tip={change.oldPath ? `${CHANGE_LABELS[change.kind]} depuis ${change.oldPath}` : CHANGE_LABELS[change.kind]}>
            {CHANGE_LETTERS[change.kind]}
          </span>
          <span className="min-w-0 shrink truncate">{fileName(change.path)}</span>
          {depth === 0 && view === GitFileView.List && <span className="min-w-0 flex-1 truncate text-tily-xs text-tily-muted">{fileFolder(change.path)}</span>}
          {(depth > 0 || view === GitFileView.Tree) && <span className="flex-1" />}
        </span>
        <GitFileStats added={change.added} deleted={change.deleted} />
      </button>
    )
  }

  const totals = fileTotals(details.files)
  const renderTree = () =>
    fileTreeRows(details.files).map((row) =>
      row.kind === FileTreeRowKind.Folder ? (
        <p key={row.key} className="flex h-[22px] shrink-0 items-center truncate pr-[12px] text-tily-xs text-tily-muted" style={{ paddingLeft: 12 + row.depth * 14 }}>
          {row.name}
        </p>
      ) : (
        renderFile(row.change, row.depth)
      )
    )
  const renderParent = (parent: string) => {
    const handleReveal = () => revealCommit(parent)
    return (
      <button key={parent} type="button" className="cursor-pointer text-tily-green-deep hover:underline" data-tip="Aller au commit parent" onClick={handleReveal}>
        {shortSha(parent)}
      </button>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={CARD}>
        {heading}
        <p className="text-[13.5px] font-semibold break-words text-tily-ink">{subjectOf(details.message)}</p>
        {body && <pre className="max-h-[160px] overflow-auto font-sans text-tily-sm whitespace-pre-wrap text-tily-ink-soft">{body}</pre>}
        <div className="flex flex-wrap items-baseline gap-x-[12px] gap-y-[2px] text-tily-xs text-tily-muted">
          <button type="button" className="cursor-pointer text-tily-green-deep hover:underline" data-tip="Copier le SHA" onClick={handleCopySha}>
            {details.sha.slice(0, 12)}
          </button>
          <span className="flex items-center gap-[6px]" data-tip={details.email}>
            <GitAvatar author={details.author} email={details.email} size={20} />
            {details.author}
          </span>
          <span>{fullDate(details.date)}</span>
          {stash && <span>{`Stash sur ${shortSha(details.parents[0])}`}</span>}
          {!stash && details.parents.length > 0 && (
            <span className="flex items-baseline gap-[6px]">
              {details.parents.length > 1 ? 'Merge de' : 'Parent'}
              {details.parents.map(renderParent)}
            </span>
          )}
        </div>
        {actions}
      </div>
      <div className="flex shrink-0 items-center gap-[8px] px-[12px] pt-[12px] pb-[4px]">
        <p className={`min-w-0 flex-1 truncate ${SECTION_TITLE}`}>{plural(details.files.length, 'fichier modifié', 'fichiers modifiés')}</p>
        <GitFileStats added={totals.added} deleted={totals.deleted} />
        <GitFileViewToggle />
      </div>
      <div role="listbox" aria-label="Fichiers du commit : Entrée ou clic pour voir le diff" className="min-h-0 flex-1 overflow-auto pb-[4px]" onKeyDown={handleKeyDown}>
        {view === GitFileView.Tree ? renderTree() : details.files.map((change) => renderFile(change))}
      </div>
    </div>
  )
}
