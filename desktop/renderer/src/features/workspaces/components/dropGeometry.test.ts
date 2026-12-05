import { describe, expect, it } from 'vitest'
import { PaneEdge } from '../../../model/session'
import { nearestEdge, sameDropTarget, samePaneDropTarget } from './dropGeometry'

const rect = { left: 100, right: 300, top: 50, bottom: 250, width: 200, height: 200 } as DOMRect

describe('dropGeometry', () => {
  it('trouve le bord le plus proche du pointeur', () => {
    expect(nearestEdge(rect, 110, 150)).toBe(PaneEdge.Left)
    expect(nearestEdge(rect, 290, 150)).toBe(PaneEdge.Right)
    expect(nearestEdge(rect, 200, 55)).toBe(PaneEdge.Top)
    expect(nearestEdge(rect, 200, 245)).toBe(PaneEdge.Bottom)
  })

  it('normalise les distances par la taille du pane', () => {
    const wide = { left: 0, right: 1000, top: 0, bottom: 100, width: 1000, height: 100 } as DOMRect
    expect(nearestEdge(wide, 100, 40)).toBe(PaneEdge.Left)
  })

  it('compare les cibles d’onglet', () => {
    expect(sameDropTarget(null, null)).toBe(true)
    expect(sameDropTarget(null, { workspaceId: 'w' })).toBe(false)
    expect(sameDropTarget({ workspaceId: 'w', beforeTabId: 't' }, { workspaceId: 'w', beforeTabId: 't' })).toBe(true)
    expect(sameDropTarget({ workspaceId: 'w', beforeTabId: 't' }, { workspaceId: 'w' })).toBe(false)
  })

  it('compare les cibles de pane', () => {
    expect(samePaneDropTarget(null, null)).toBe(true)
    expect(samePaneDropTarget({ paneId: 'a', edge: PaneEdge.Left }, { paneId: 'a', edge: PaneEdge.Left })).toBe(true)
    expect(samePaneDropTarget({ paneId: 'a', edge: PaneEdge.Left }, { paneId: 'a', edge: PaneEdge.Top })).toBe(false)
    expect(samePaneDropTarget({ paneId: 'a', edge: PaneEdge.Left }, null)).toBe(false)
  })
})
