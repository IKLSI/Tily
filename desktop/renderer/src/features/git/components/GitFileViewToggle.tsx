import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { GitFileView, useGitFileViewStore } from '../gitFileViewStore'

const BUTTON = 'flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-tily-sm'

export function GitFileViewToggle() {
  const view = useGitFileViewStore((store) => store.view)
  const setView = useGitFileViewStore((store) => store.setView)
  const handleList = () => setView(GitFileView.List)
  const handleTree = () => setView(GitFileView.Tree)
  const tone = (active: boolean) => (active ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-muted hover:text-tily-ink')
  return (
    <span className="flex items-center gap-[2px]">
      <button type="button" className={`${BUTTON} ${tone(view === GitFileView.List)}`} aria-label="Afficher en liste" aria-pressed={view === GitFileView.List} data-tip="Liste" onClick={handleList}>
        <Icon name={IconName.Menu} size={13} />
      </button>
      <button type="button" className={`${BUTTON} ${tone(view === GitFileView.Tree)}`} aria-label="Afficher en arbre" aria-pressed={view === GitFileView.Tree} data-tip="Arbre" onClick={handleTree}>
        <Icon name={IconName.Folder} size={13} />
      </button>
    </span>
  )
}
