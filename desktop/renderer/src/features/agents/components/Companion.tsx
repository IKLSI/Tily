import { AgentState } from '../../../bridge/messages'
import { CompanionShape } from '../companion'

interface CompanionProps {
  shape: CompanionShape
  state: AgentState
  size: number
  tint: string
  ratio?: number | null
  high?: boolean
  badge?: boolean
}

const RING_RADIUS = 20
const RING_LENGTH = 2 * Math.PI * RING_RADIUS
const BODY = 'stroke-[2] [stroke-linejoin:round]'

const BADGES: Partial<Record<AgentState, string>> = { [AgentState.Working]: '⌨', [AgentState.Waiting]: '?', [AgentState.Error]: '!' }

const STATE_COLORS: Record<AgentState, string> = {
  [AgentState.Working]: 'var(--color-tily-status-working)',
  [AgentState.Waiting]: 'var(--color-tily-status-waiting)',
  [AgentState.Done]: 'var(--color-tily-status-done)',
  [AgentState.Error]: 'var(--color-tily-status-error)',
  [AgentState.Unknown]: 'var(--color-tily-status-unknown)',
}

const renderBody = (shape: CompanionShape) => {
  switch (shape) {
    case CompanionShape.Triangle:
      return <path className={BODY} d="M22 8 L36 33 L8 33 Z" />
    case CompanionShape.Square:
      return <rect className={BODY} x="9" y="9" width="26" height="26" rx="7" />
    case CompanionShape.Hexagon:
      return <path className={BODY} d="M22 7 L35 14.5 L35 29.5 L22 37 L9 29.5 L9 14.5 Z" />
    case CompanionShape.Pentagon:
      return <path className={BODY} d="M22 7 L36 17.5 L31 34 L13 34 L8 17.5 Z" />
    case CompanionShape.Round:
      return <circle className={BODY} cx="22" cy="22" r="14" />
  }
}

const renderFace = (state: AgentState) => {
  switch (state) {
    case AgentState.Done:
      return <path d="M16 22l4 4 8-9" fill="none" stroke="var(--color-tily-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    case AgentState.Error:
      return <path d="M18 20l3 3m0-3l-3 3M26 20l3 3m0-3l-3 3" stroke="var(--color-tily-ink)" strokeWidth="1.6" strokeLinecap="round" />
    case AgentState.Unknown:
      return null
    default:
      return (
        <g className="companion-eyes">
          <circle cx="17.5" cy="21" r="1.6" fill="var(--color-tily-ink)" />
          <circle cx="26.5" cy="21" r="1.6" fill="var(--color-tily-ink)" />
        </g>
      )
  }
}

export function Companion({ shape, state, size, tint, ratio = null, high = false, badge = false }: CompanionProps) {
  const stateColor = STATE_COLORS[state]
  const gaugeColor = high ? 'var(--color-tily-status-waiting)' : 'var(--color-tily-green)'
  const glyph = badge ? BADGES[state] : undefined
  return (
    <span className="companion relative inline-block shrink-0" data-state={state} style={{ width: size, height: size, ['--companion-state' as string]: stateColor, ['--companion-tint' as string]: tint }}>
      <svg viewBox="0 0 44 44" className="size-full overflow-visible" aria-hidden="true">
        <circle cx="22" cy="22" r={RING_RADIUS} fill="none" stroke="var(--color-tily-line)" strokeWidth="2.2" />
        {state === AgentState.Waiting && <circle className="companion-halo" cx="22" cy="22" r={RING_RADIUS} fill="none" stroke="var(--companion-state)" strokeWidth="2" />}
        {state === AgentState.Working && <path className="companion-orbit" d="M22 2 A20 20 0 0 1 42 22" fill="none" stroke="var(--companion-state)" strokeWidth="2.2" strokeLinecap="round" />}
        {state !== AgentState.Working && state !== AgentState.Unknown && <circle cx="22" cy="22" r={RING_RADIUS} fill="none" stroke="var(--companion-state)" strokeWidth="2.2" opacity={ratio === null ? 1 : 0.35} />}
        {ratio !== null && ratio > 0 && (
          <circle cx="22" cy="22" r={RING_RADIUS} fill="none" stroke={gaugeColor} strokeWidth="2.2" strokeLinecap="round" strokeDasharray={RING_LENGTH} strokeDashoffset={RING_LENGTH * (1 - ratio)} transform="rotate(-90 22 22)" />
        )}
        <g className="companion-body" fill="color-mix(in srgb, var(--companion-tint) 22%, var(--color-tily-paper))" stroke="var(--companion-tint)">
          {renderBody(shape)}
          {renderFace(state)}
        </g>
      </svg>
      {glyph && (
        <span aria-hidden="true" className="absolute -right-1.5 -bottom-1 flex size-[18px] items-center justify-center rounded-full border border-tily-line bg-tily-raised text-[10px]" style={{ color: stateColor }}>
          {glyph}
        </span>
      )}
    </span>
  )
}
