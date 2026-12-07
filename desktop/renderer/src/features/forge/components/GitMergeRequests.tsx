import { useEffect, type MouseEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ForgeKind, type ForgeRemote, type MergeRequest } from '../../../bridge/forgeMessages'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { Spinner } from '../../../components/Spinner'
import { sameFolder } from '../../../model/paths'
import { PANEL_HEADER_BUTTON } from '../../right-panel/components/rightPanelStyles'
import { branchKey, useForgeStore } from '../forgeStore'
import { clearMergeRequestFilters, listMergeRequests, openMergeRequest, refreshMergeRequests, requestBranchMergeRequests, toggleMergeRequests } from '../mergeRequestActions'
import { filterActive, filterMergeRequests } from '../mergeRequestFilter'
import { openMergeRequestForm } from '../mergeRequestFormActions'
import { kindNoun, sectionTitle } from '../mergeRequestLabels'
import { BranchEditMergeRequestButton } from './BranchEditMergeRequestButton'
import { MergeRequestEmpty } from './MergeRequestEmpty'
import { MergeRequestFilters } from './MergeRequestFilters'
import { MergeRequestPill } from './MergeRequestPill'
import { MergeRequestRow } from './MergeRequestRow'

interface GitMergeRequestsProps {
  root: string
  branch: string | null
}

const listPageOf = (forge: ForgeRemote): string => `${forge.webUrl}${forge.kind === ForgeKind.GitHub ? '/pulls' : '/-/merge_requests'}`

const currentFirst = (items: MergeRequest[], branch: string | null): MergeRequest[] =>
  branch ? [...items.filter((item) => item.sourceBranch === branch), ...items.filter((item) => item.sourceBranch !== branch)] : items

export function GitMergeRequests({ root, branch }: GitMergeRequestsProps) {
  const { expanded, listing, filter } = useForgeStore(useShallow((store) => ({ expanded: store.expanded, listing: store.listing, filter: store.filter })))
  const branchResult = useForgeStore((store) => (branch ? store.branches[branchKey(root, branch)] : undefined))

  useEffect(() => {
    if (branch) {
      requestBranchMergeRequests(root, branch)
    }
  }, [root, branch])
  useEffect(() => {
    listMergeRequests(root)
  }, [root])

  const current = listing && sameFolder(listing.path, root) ? listing : null
  const list = current?.list ?? null
  const forge = list?.forge ?? branchResult?.forge
  const noun = kindNoun(forge?.kind)
  const items = list ? currentFirst(filterMergeRequests(list.items, filter), branch) : []
  const error = current?.error ?? (list ? null : (branchResult?.error ?? null))
  const count = list ? (filterActive(filter) ? `${items.length}/${list.items.length}` : `${list.items.length}${list.truncated ? '+' : ''}`) : ''
  const handleCreate = () => openMergeRequestForm(root, branch ?? undefined)
  const handleRefresh = () => refreshMergeRequests(root, branch)
  const handleOpenList = (event: MouseEvent) => {
    if (forge) {
      openMergeRequest(listPageOf(forge), event.shiftKey)
    }
  }
  const emptyMessage = filterActive(filter) ? `Aucune ${noun} ne correspond aux filtres.` : `Aucune ${noun} ouverte.`
  const emptyAction = filterActive(filter) ? { actionLabel: 'Effacer les filtres', onAction: clearMergeRequestFilters } : {}
  const listLabel = forge ? `Toutes les ${noun} sur ${forge.host}` : ''

  return (
    <div className="flex max-h-[45%] shrink-0 flex-col border-t border-tily-line">
      <div className="flex h-[28px] shrink-0 items-center gap-[6px] pr-[6px] pl-[6px]">
        <button
          type="button"
          aria-expanded={expanded}
          className="flex min-w-0 cursor-pointer items-center gap-[4px] rounded-tily-sm text-left text-tily-xs font-semibold tracking-[0.06em] text-tily-ink uppercase"
          onClick={toggleMergeRequests}
        >
          <Icon name={IconName.Chevron} size={10} className={`shrink-0 -translate-y-[0.75px] transition-transform ${expanded ? 'rotate-90' : ''}`} />
          <span className="truncate">{sectionTitle(forge?.kind)}</span>
          <span className="ml-[4px] shrink-0 text-tily-xs font-normal tracking-normal text-tily-muted normal-case">{count}</span>
        </button>
        {current?.loading && <Spinner />}
        <span className="ml-auto" />
        {branch && <MergeRequestPill path={root} branch={branch} className="min-w-0 text-tily-xs" />}
        {branch && <BranchEditMergeRequestButton path={root} branch={branch} />}
        {forge && (
          <button type="button" className={PANEL_HEADER_BUTTON} data-tip={listLabel} aria-label={listLabel} onClick={handleOpenList}>
            <Icon name={forge.kind === ForgeKind.GitHub ? IconName.GitHub : IconName.GitLab} />
          </button>
        )}
        {branchResult?.creatable && branch && (
          <button type="button" className={PANEL_HEADER_BUTTON} data-tip={`Créer une ${noun} depuis « ${branch} »`} aria-label={`Créer une ${noun} depuis ${branch}`} onClick={handleCreate}>
            <Icon name={IconName.Plus} />
          </button>
        )}
        <button type="button" className={PANEL_HEADER_BUTTON} data-tip={`Actualiser les ${noun}`} aria-label={`Actualiser les ${noun}`} onClick={handleRefresh}>
          <Icon name={IconName.Refresh} />
        </button>
      </div>
      {expanded && (
        <div className="flex min-h-0 flex-col">
          {error && <p className="px-[12px] pb-[6px] text-tily-sm break-words text-tily-error">{error}</p>}
          {list && (
            <>
              <MergeRequestFilters items={list.items} currentUser={list.currentUser} />
              <div className="flex min-h-0 flex-col gap-[2px] overflow-y-auto px-[2px] py-[4px]" role="list" aria-label={sectionTitle(forge?.kind)}>
                {items.length === 0 ? (
                  <MergeRequestEmpty message={emptyMessage} {...emptyAction} />
                ) : (
                  items.map((item) => (
                    <div key={item.number} role="listitem">
                      <MergeRequestRow path={root} kind={forge?.kind} item={item} current={item.sourceBranch === branch} />
                    </div>
                  ))
                )}
                {list.truncated && <p className="px-[10px] py-[4px] text-tily-xs text-tily-muted">{`Seules les ${list.items.length} ${noun} les plus récentes sont chargées.`}</p>}
              </div>
            </>
          )}
          {!list && !error && current?.loading && <p className="px-[12px] pb-[6px] text-tily-sm text-tily-muted">{`Lecture des ${noun}…`}</p>}
        </div>
      )}
    </div>
  )
}
