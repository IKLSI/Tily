import { memo, Suspense, useLayoutEffect, useRef, useState } from 'react'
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
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [slot, setSlot] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const tab = tabs.current[view]
    if (tab) {
      setSlot({ left: tab.offsetLeft, width: tab.offsetWidth })
    }
  }, [view, width])
  return (
    <aside data-right-panel="" aria-label="Panneau de droite" className="flex h-full min-h-0 shrink-0 flex-col overflow-hidden bg-tily-paper" style={{ width }}>
      <div className="flex h-[44px] shrink-0 items-end border-b border-tily-line bg-tily-panel pr-[8px] pl-[10px]">
        <div role="tablist" aria-label="Vue du panneau" className="relative flex min-w-0 flex-1 items-end gap-[2px]">
          {slot && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[-1px] left-0 h-[35px] rounded-t-[8px] border border-tily-line border-b-tily-paper bg-tily-paper shadow-[0_-1px_0_0_rgb(255_255_255/0.03)] transition-[transform,width] duration-300 ease-out"
              style={{ width: slot.width, transform: `translateX(${slot.left}px)` }}
            />
          )}
          {VIEWS.map((entry) => {
            const selected = entry.view === view
            const handleSelect = () => showPanelView(entry.view)
            const setTab = (element: HTMLButtonElement | null) => {
              tabs.current[entry.view] = element
            }
            return (
              <button
                key={entry.view}
                ref={setTab}
                type="button"
                role="tab"
                aria-selected={selected}
                data-tip={withShortcut(entry.label, shortcutText(entry.command))}
                className={`relative flex h-[34px] shrink-0 cursor-pointer items-center gap-[6px] px-[10px] text-tily-sm font-medium whitespace-nowrap transition-colors duration-200 ${selected ? 'text-tily-ink' : 'text-tily-muted hover:text-tily-ink'}`}
                onClick={handleSelect}
              >
                <Icon name={entry.icon} size={14} className={selected ? 'text-tily-green-deep' : ''} />
                {entry.label}
              </button>
            )
          })}
        </div>
        <button type="button" className={`${PANEL_HEADER_BUTTON} mb-[10px] ml-[6px] shrink-0`} aria-label="Masquer le panneau" data-tip="Masquer le panneau" onClick={onClose}>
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
