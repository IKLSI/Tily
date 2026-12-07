import type { ChangeEvent, KeyboardEvent } from 'react'
import type { MergeRequest } from '../../../bridge/forgeMessages'
import { clearMergeRequestFilters, setMergeRequestText, toggleMergeRequestAssignee, toggleMergeRequestLabel } from '../mergeRequestActions'
import { assigneeFacets, labelFacets } from '../mergeRequestFilter'
import { useForgeStore } from '../forgeStore'
import { MergeRequestFacetButton } from './MergeRequestFacetButton'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'

interface MergeRequestFiltersProps {
  items: MergeRequest[]
  currentUser: string | undefined
}

const SEARCH_INPUT =
  'h-[26px] w-full rounded-tily-sm border border-tily-line bg-tily-panel pr-[6px] pl-[22px] text-tily-sm text-tily-ink outline-none placeholder:text-tily-muted focus:border-tily-focus [&::-webkit-search-cancel-button]:hidden'

const CLEAR_TEXT = 'absolute top-1/2 right-[3px] flex size-[20px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-tily-sm text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'

const handleClearText = () => setMergeRequestText('')

const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => setMergeRequestText(event.target.value)

const handleTextKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key === 'Escape' && event.currentTarget.value.length > 0) {
    event.stopPropagation()
    setMergeRequestText('')
  }
}

export function MergeRequestFilters({ items, currentUser }: MergeRequestFiltersProps) {
  const filter = useForgeStore((store) => store.filter)
  const labels = labelFacets(items, filter.labels).map((label) => ({ id: label, label }))
  const assignees = assigneeFacets(items, filter.assignees, currentUser).map((user) => ({
    id: user.login,
    label: user.login === currentUser ? `Moi (${user.name})` : user.name,
  }))

  return (
    <div className="mx-[10px] flex flex-wrap items-center gap-[4px] border-b border-tily-line pb-[8px]">
      <div className="relative min-w-[96px] flex-1">
        <Icon name={IconName.Search} className="pointer-events-none absolute top-1/2 left-[6px] -translate-y-1/2 text-tily-muted" />
        <input
          type="search"
          className={SEARCH_INPUT}
          value={filter.text}
          placeholder="Rechercher"
          aria-label="Rechercher dans les MR/PR"
          data-tip="Titre, numéro, auteur ou branche"
          onChange={handleTextChange}
          onKeyDown={handleTextKeyDown}
        />
        {filter.text.length > 0 && (
          <button type="button" className={CLEAR_TEXT} aria-label="Effacer la recherche" data-tip="Effacer la recherche" onClick={handleClearText}>
            <Icon name={IconName.Close} size={10} />
          </button>
        )}
      </div>
      <MergeRequestFacetButton label="Labels" options={labels} selected={filter.labels} emptyMessage="Aucun label dans la liste" onToggle={toggleMergeRequestLabel} />
      <MergeRequestFacetButton label="Assignés" options={assignees} selected={filter.assignees} emptyMessage="Aucun assigné dans la liste" onToggle={toggleMergeRequestAssignee} />
      {(filter.labels.length > 0 || filter.assignees.length > 0) && (
        <button type="button" className="flex size-[26px] cursor-pointer items-center justify-center rounded-tily-sm text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink" aria-label="Effacer les filtres" data-tip="Effacer les filtres" onClick={clearMergeRequestFilters}>
          <Icon name={IconName.Close} />
        </button>
      )}
    </div>
  )
}
