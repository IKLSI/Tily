import { describe, expect, it } from 'vitest'
import { createPane, isLeaf, panesOf, PaneEdge, SPLIT_RATIO_DEFAULT, SPLIT_RATIO_MAX, SplitAxis, type SplitNode } from './session'
import { equalizeNode, insertBeside, pruneNode, setRatioAt, splitDepth, splitLeaf, swapPanes, updatePane } from './splitTree'

const first = createPane('/tmp/a', 'zsh')
const second = createPane('/tmp/b', 'zsh')
const third = createPane('/tmp/c', 'zsh')
const leaf: SplitNode = { pane: first }

const ids = (node: SplitNode): string[] => panesOf(node).map((pane) => pane.id)

describe('splitTree', () => {
  it('splitLeaf divise le pane visé avec le ratio par défaut', () => {
    const node = splitLeaf(leaf, first.id, SplitAxis.Horizontal, second)

    expect(ids(node)).toEqual([first.id, second.id])
    expect(isLeaf(node) ? null : node.ratio).toBe(SPLIT_RATIO_DEFAULT)
    expect(splitDepth(node)).toBe(1)
  })

  it('pruneNode retire un pane et remonte son voisin', () => {
    const node = splitLeaf(leaf, first.id, SplitAxis.Horizontal, second)

    expect(pruneNode(node, second.id)).toEqual(leaf)
    expect(pruneNode(leaf, first.id)).toBeNull()
  })

  it('updatePane rend le même nœud quand le pane est absent', () => {
    const node = splitLeaf(leaf, first.id, SplitAxis.Vertical, second)

    expect(updatePane(node, 'absent', { path: '/ailleurs' })).toBe(node)
    expect(panesOf(updatePane(node, second.id, { path: '/ailleurs' }))[1]?.path).toBe('/ailleurs')
  })

  it('insertBeside place l’arbre inséré du côté du bord visé', () => {
    const node = insertBeside(leaf, first.id, PaneEdge.Left, { pane: third })

    expect(ids(node)).toEqual([third.id, first.id])
    expect(isLeaf(node) ? null : node.axis).toBe(SplitAxis.Horizontal)
  })

  it('swapPanes échange deux panes et ignore un identifiant inconnu', () => {
    const node = splitLeaf(leaf, first.id, SplitAxis.Horizontal, second)

    expect(ids(swapPanes(node, first.id, second.id))).toEqual([second.id, first.id])
    expect(swapPanes(node, first.id, 'absent')).toBe(node)
  })

  it('setRatioAt borne le ratio', () => {
    const node = splitLeaf(leaf, first.id, SplitAxis.Horizontal, second)

    const resized = setRatioAt(node, [], 2)

    expect(isLeaf(resized) ? null : resized.ratio).toBe(SPLIT_RATIO_MAX)
  })

  it('equalizeNode répartit selon le nombre de panes le long de l’axe', () => {
    const node = splitLeaf(splitLeaf(leaf, first.id, SplitAxis.Horizontal, second), second.id, SplitAxis.Horizontal, third)

    const equalized = equalizeNode(node)

    expect(isLeaf(equalized) ? null : equalized.ratio).toBeCloseTo(1 / 3)
  })
})
