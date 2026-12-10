import { GitSegmentKind, type GitGraphRow, type GitGraphSegment } from '../../../bridge/gitMessages'
import { avatarInkFill, avatarNodeFill } from '../authorAvatar'
import { GitNodeKind, GRAPH_LANE_WIDTH, GRAPH_ROW_HEIGHT, laneStroke } from './gitGraphStyles'

interface GitNodeAvatar {
  initials: string
  color: number
}

interface GitGraphCellProps {
  graph: GitGraphRow
  width: number
  node: GitNodeKind
  avatar?: GitNodeAvatar
  head?: boolean
  labelled: boolean
}

const NODE_RADIUS = 11
const MERGE_RADIUS = 5
const STASH_SIZE = 16
const CORNER_RADIUS = 10
const DASH = '3 3'
const MIDDLE = GRAPH_ROW_HEIGHT / 2

const laneX = (lane: number): number => lane * GRAPH_LANE_WIDTH + GRAPH_LANE_WIDTH / 2

const segmentPath = ({ from, to, kind }: GitGraphSegment): string => {
  const [start, end] = [laneX(from), laneX(to)]
  const direction = Math.sign(end - start)
  const radius = CORNER_RADIUS
  if (kind === GitSegmentKind.Through) {
    return `M${start} 0V${GRAPH_ROW_HEIGHT}`
  }
  if (kind === GitSegmentKind.In) {
    return start === end ? `M${start} 0V${MIDDLE}` : `M${start} 0V${MIDDLE - radius}Q${start} ${MIDDLE} ${start + direction * radius} ${MIDDLE}H${end}`
  }
  return start === end ? `M${start} ${MIDDLE}V${GRAPH_ROW_HEIGHT}` : `M${start} ${MIDDLE}H${end - direction * radius}Q${end} ${MIDDLE} ${end} ${MIDDLE + radius}V${GRAPH_ROW_HEIGHT}`
}

export function GitGraphCell({ graph, width, node, avatar, head = false, labelled }: GitGraphCellProps) {
  const x = laneX(graph.lane)
  const stroke = laneStroke(graph.color)

  const renderNode = () => {
    switch (node) {
      case GitNodeKind.Merge:
        return <circle cx={x} cy={MIDDLE} r={MERGE_RADIUS} strokeWidth={head ? 3 : 2.5} className={`fill-tily-panel ${stroke}`} />
      case GitNodeKind.Stash:
        return <rect x={x - STASH_SIZE / 2} y={MIDDLE - STASH_SIZE / 2} width={STASH_SIZE} height={STASH_SIZE} rx={4} strokeWidth={1.5} strokeDasharray={DASH} className={`fill-tily-panel ${stroke}`} />
      case GitNodeKind.WorkingTree:
        return <circle cx={x} cy={MIDDLE} r={NODE_RADIUS} strokeWidth={1.5} strokeDasharray={DASH} className={`fill-tily-panel ${stroke}`} />
      default:
        return (
          <>
            <circle cx={x} cy={MIDDLE} r={NODE_RADIUS} strokeWidth={head ? 3 : 2} className={`${avatar ? avatarNodeFill(avatar.color) : 'fill-tily-muted'} ${stroke}`} />
            <text x={x} y={MIDDLE} dy="0.35em" textAnchor="middle" fontSize={9} fontWeight={700} className={avatar ? avatarInkFill(avatar.color) : 'fill-tily-muted'}>
              {avatar?.initials}
            </text>
          </>
        )
    }
  }

  return (
    <svg width={width} height={GRAPH_ROW_HEIGHT} className="shrink-0 overflow-hidden" aria-hidden="true">
      {labelled && <path d={`M0 ${MIDDLE}H${x}`} strokeWidth={1.5} className={stroke} />}
      {graph.segments.map((segment, index) => (
        <path key={index} d={segmentPath(segment)} fill="none" strokeWidth={2} strokeDasharray={segment.dashed ? DASH : undefined} className={laneStroke(segment.color)} />
      ))}
      {renderNode()}
    </svg>
  )
}
