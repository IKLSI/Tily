import { isLeaf, panesOf, PaneEdge, SPLIT_RATIO_DEFAULT, SPLIT_RATIO_MAX, SPLIT_RATIO_MIN, SplitAxis, type Pane, type SplitLeaf, type SplitNode, type SplitPath } from './session'

const clampRatio = (ratio: number): number => Math.min(SPLIT_RATIO_MAX, Math.max(SPLIT_RATIO_MIN, ratio))

const replaceNode = (node: SplitNode, paneId: string, replacement: (leaf: SplitLeaf) => SplitNode): SplitNode => {
  if (isLeaf(node)) {
    return node.pane.id === paneId ? replacement(node) : node
  }
  const a = replaceNode(node.a, paneId, replacement)
  const b = replaceNode(node.b, paneId, replacement)
  return a === node.a && b === node.b ? node : { ...node, a, b }
}

export const pruneNode = (node: SplitNode, paneId: string): SplitNode | null => {
  if (isLeaf(node)) {
    return node.pane.id === paneId ? null : node
  }
  const a = pruneNode(node.a, paneId)
  const b = pruneNode(node.b, paneId)
  if (a && b) {
    return { ...node, a, b }
  }
  return a ?? b
}

export const updatePane = (node: SplitNode, paneId: string, patch: Partial<Pane>): SplitNode =>
  replaceNode(node, paneId, (leaf) => ({ pane: { ...leaf.pane, ...patch } }))

export const splitLeaf = (node: SplitNode, paneId: string, axis: SplitAxis, pane: Pane): SplitNode =>
  replaceNode(node, paneId, (leaf): SplitNode => ({ axis, ratio: SPLIT_RATIO_DEFAULT, a: leaf, b: { pane } }))

export const insertBeside = (node: SplitNode, paneId: string, edge: PaneEdge, inserted: SplitNode): SplitNode =>
  replaceNode(node, paneId, (leaf): SplitNode => {
    const axis = edge === PaneEdge.Left || edge === PaneEdge.Right ? SplitAxis.Horizontal : SplitAxis.Vertical
    const insertedFirst = edge === PaneEdge.Left || edge === PaneEdge.Top
    return { axis, ratio: SPLIT_RATIO_DEFAULT, a: insertedFirst ? inserted : leaf, b: insertedFirst ? leaf : inserted }
  })

export const splitDepth = (node: SplitNode): number => (isLeaf(node) ? 0 : 1 + Math.max(splitDepth(node.a), splitDepth(node.b)))

const swappedLeaf = (leaf: SplitLeaf, first: Pane, second: Pane): SplitLeaf => {
  if (leaf.pane.id === first.id) {
    return { pane: second }
  }
  return leaf.pane.id === second.id ? { pane: first } : leaf
}

const mapLeaves = (node: SplitNode, map: (leaf: SplitLeaf) => SplitLeaf): SplitNode =>
  isLeaf(node) ? map(node) : { ...node, a: mapLeaves(node.a, map), b: mapLeaves(node.b, map) }

export const swapPanes = (node: SplitNode, firstId: string, secondId: string): SplitNode => {
  const panes = panesOf(node)
  const first = panes.find((pane) => pane.id === firstId)
  const second = panes.find((pane) => pane.id === secondId)
  return first && second && first !== second ? mapLeaves(node, (leaf) => swappedLeaf(leaf, first, second)) : node
}

export const setRatioAt = (node: SplitNode, path: SplitPath, ratio: number): SplitNode => {
  if (isLeaf(node)) {
    return node
  }
  const [side, ...rest] = path
  if (side === undefined) {
    return { ...node, ratio: clampRatio(ratio) }
  }
  return { ...node, [side]: setRatioAt(node[side], rest, ratio) }
}

const spanAlong = (node: SplitNode, axis: SplitAxis): number => {
  if (isLeaf(node)) {
    return 1
  }
  const a = spanAlong(node.a, axis)
  const b = spanAlong(node.b, axis)
  return node.axis === axis ? a + b : Math.max(a, b)
}

export const equalizeNode = (node: SplitNode): SplitNode => {
  if (isLeaf(node)) {
    return node
  }
  const a = equalizeNode(node.a)
  const b = equalizeNode(node.b)
  const spanA = spanAlong(a, node.axis)
  const ratio = clampRatio(spanA / (spanA + spanAlong(b, node.axis)))
  return a === node.a && b === node.b && ratio === node.ratio ? node : { ...node, ratio, a, b }
}
