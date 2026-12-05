import type { Pane } from '../../../model/session'
import { folderName } from '../../../model/session'
import { joinPane } from '../../terminal/terminalActions'
import { useAgentStore } from '../agentStore'
import { companionTip, contextRatio, hueOf, spriteState } from '../companion'
import { BODY_X, BODY_Y, GRID_HEIGHT, GRID_WIDTH, toolKindOf } from '../pixelSprite'
import { useCompanionsEnabled, usePaneTabName, usePaneTint } from '../useCompanions'
import { PixelCompanion } from './PixelCompanion'

const BODY_HALF_WIDTH = 6
const PERCENT = 100
const TIP_POSITION = { left: `${((BODY_X + BODY_HALF_WIDTH) / GRID_WIDTH) * PERCENT}%`, bottom: `${((GRID_HEIGHT - BODY_Y) / GRID_HEIGHT) * PERCENT}%` }

interface CompanionDockProps {
  pane: Pane
}

export function CompanionDock({ pane }: CompanionDockProps) {
  const enabled = useCompanionsEnabled()
  return enabled ? <ActiveCompanionDock pane={pane} /> : null
}

function ActiveCompanionDock({ pane }: CompanionDockProps) {
  const agent = useAgentStore((state) => state.agents[pane.id])
  const tint = usePaneTint(pane.id, pane.path)
  const tabName = usePaneTabName(pane.id)
  if (!agent) {
    return null
  }
  const ratio = contextRatio(agent)
  const handleJoin = () => joinPane(pane.id)
  const paneName = folderName(pane.path) || pane.shell
  const tip = companionTip(agent, tabName)
  return (
    <button
      type="button"
      className="group pointer-events-auto absolute right-3 bottom-3 z-10 cursor-pointer p-1 opacity-70 transition-opacity hover:opacity-100"
      aria-label={`Aller au pane de ${paneName} `}
      onClick={handleJoin}
    >
      <PixelCompanion state={spriteState(agent)} tool={toolKindOf(agent.tool)} ratio={ratio} hue={hueOf(tint)} />
      <span style={TIP_POSITION} className="pointer-events-none absolute z-20 mb-1 hidden -translate-x-1/2 rounded-tily-sm border border-tily-line bg-tily-raised px-2 py-1 text-tily-xs leading-snug whitespace-nowrap text-tily-ink shadow-tily-popover group-hover:block group-focus-visible:block">{tip}</span>
    </button>
  )
}
