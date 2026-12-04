import type { Pane } from '../../../model/session'
import { folderName } from '../../../model/session'
import { joinPane } from '../../terminal/terminalActions'
import { useAgentStore } from '../agentStore'
import { companionLabel, companionSize, contextRatio, isContextHigh, shapeOf, visibleSubagents } from '../companion'
import { useCompanionSubagents, useCompanionsEnabled, usePaneTint } from '../useCompanions'
import { Companion } from './Companion'

interface CompanionDockProps {
  pane: Pane
}

const SUBAGENT_SIZE = 22

export function CompanionDock({ pane }: CompanionDockProps) {
  const enabled = useCompanionsEnabled()
  return enabled ? <ActiveCompanionDock pane={pane} /> : null
}

function ActiveCompanionDock({ pane }: CompanionDockProps) {
  const showSubagents = useCompanionSubagents()
  const agent = useAgentStore((state) => state.agents[pane.id])
  const tint = usePaneTint(pane.id, pane.path)
  if (!agent) {
    return null
  }
  const ratio = contextRatio(agent)
  const shape = shapeOf(pane.id)
  const handleJoin = () => joinPane(pane.id)
  const label = companionLabel(agent, folderName(pane.path) || pane.shell)
  return (
    <div className="pointer-events-none absolute right-3 bottom-3 z-10 flex items-end gap-2.5">
      {showSubagents && visibleSubagents(agent) > 0 && (
        <div className="flex items-end gap-1 opacity-80">
          {Array.from({ length: visibleSubagents(agent) }, (_, index) => (
            <Companion key={index} shape={shape} state={agent.state} size={SUBAGENT_SIZE} tint={tint} />
          ))}
        </div>
      )}
      <button
        type="button"
        className="group pointer-events-auto relative cursor-pointer p-1 opacity-70 transition-opacity hover:opacity-100"
        aria-label={`Aller au pane de ${folderName(pane.path)}`}
        onClick={handleJoin}
      >
        <Companion shape={shape} state={agent.state} size={companionSize(ratio)} tint={tint} ratio={ratio} high={isContextHigh(ratio)} badge />
        <span className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 hidden -translate-x-1/2 rounded-tily-sm border border-tily-line bg-tily-raised px-2 py-1 text-tily-xs leading-snug whitespace-nowrap text-tily-ink shadow-tily-popover group-hover:block">{label}</span>
      </button>
    </div>
  )
}
