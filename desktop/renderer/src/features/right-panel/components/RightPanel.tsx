import { memo, Suspense } from 'react'
import { RightPanelView } from '../../../model/session'
import { showPanelView } from '../rightPanel'
import { FileExplorer, GitPanel } from '../../../app/lazyViews'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { PANEL_HEADER_BUTTON } from './rightPanelStyles'
import { WorkspaceNotes } from '../../workspaces/components/WorkspaceNotes'
import { Command } from '../../keyboard/commands'
import { shortcutText, withShortcut } from '../../keyboard/shortcutLabels'

interface RightPanelProps {
  view: RightPanelView
  root: string
  width: number
  onClose: () => void
  onOpenTerminal: (path: string) => void
}

const VIEWS: { view: RightPanelView; label: string; icon: IconName; command: Command }[] = [
  { view: RightPanelView.Files, label: 'Fichiers', icon: IconName.Folder, command: Command.ToggleExplorer },
  { view: RightPanelView.Git, label: 'Git', icon: IconName.Branch, command: Command.ToggleGit },
  { view: RightPanelView.Notes, label: 'Notes', icon: IconName.Note, command: Command.ToggleNotes },
]

const viewContent = (view: RightPanelView, root: string, onOpenTerminal: (path: string) => void) => {
  if (view === RightPanelView.Git) {
    return <GitPanel folder={root} />
  }
  return <FileExplorer root={root} onOpenTerminal={onOpenTerminal} />
}

export const RightPanel = memo(function RightPanel({ view, root, width, onClose, onOpenTerminal }: RightPanelProps) {
  return (
    <aside data-right-panel="" aria-label="Panneau de droite" className="flex h-full min-h-0 shrink-0 flex-col overflow-hidden bg-tily-paper" style={{ width }}>
      <div role="tablist" aria-label="Vue du panneau" className="flex h-[44px] shrink-0 items-end gap-[2px] border-b border-tily-line-soft bg-tily-panel pr-[6px] pl-[8px]">
        {VIEWS.map((entry) => {
          const selected = entry.view === view
          const handleSelect = () => showPanelView(entry.view)
          return (
            <button
              key={entry.view}
              type="button"
              role="tab"
              aria-selected={selected}
              data-tip={withShortcut(entry.label, shortcutText(entry.command))}
              className={`relative flex h-[32px] cursor-pointer items-center gap-[6px] rounded-t-tily px-[10px] text-tily-sm font-medium ${selected ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'}`}
              onClick={handleSelect}
            >
              <Icon name={entry.icon} />
              {entry.label}
            </button>
          )
        })}
        <span className="flex-1" />
        <button type="button" className={`${PANEL_HEADER_BUTTON} mb-[3px]`} aria-label="Masquer le panneau" data-tip="Masquer le panneau" onClick={onClose}>
          <Icon name={IconName.Close} />
        </button>
      </div>
      {view !== RightPanelView.Notes && <Suspense fallback={null}>{viewContent(view, root, onOpenTerminal)}</Suspense>}
      <div className={view === RightPanelView.Notes ? 'contents' : 'hidden'}>
        <WorkspaceNotes />
      </div>
    </aside>
  )
})
