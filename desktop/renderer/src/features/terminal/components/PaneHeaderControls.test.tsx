import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SplitAxis } from '../../../model/session'
import { PaneHeaderControls } from './PaneHeaderControls'

const renderControls = (zoomed: boolean) => {
  const handlers = { onSplit: vi.fn(), onToggleZoom: vi.fn(), onClose: vi.fn() }
  render(<PaneHeaderControls paneId="pane-1" active zoomed={zoomed} {...handlers} />)
  return handlers
}

describe('PaneHeaderControls', () => {
  afterEach(cleanup)

  it('divise et ferme le pane visé', () => {
    const handlers = renderControls(false)

    fireEvent.click(screen.getByRole('button', { name: 'Split côte à côte' }))
    fireEvent.click(screen.getByRole('button', { name: 'Split haut / bas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fermer le pane' }))

    expect(handlers.onSplit).toHaveBeenNthCalledWith(1, 'pane-1', SplitAxis.Horizontal)
    expect(handlers.onSplit).toHaveBeenNthCalledWith(2, 'pane-1', SplitAxis.Vertical)
    expect(handlers.onClose).toHaveBeenCalledWith('pane-1')
  })

  it('ignore les clics répétés d’un double-clic', () => {
    const handlers = renderControls(false)

    fireEvent.click(screen.getByRole('button', { name: 'Fermer le pane' }), { detail: 2 })

    expect(handlers.onClose).not.toHaveBeenCalled()
  })

  it('propose de réduire un pane agrandi', () => {
    const handlers = renderControls(true)

    fireEvent.click(screen.getByRole('button', { name: 'Réduire le pane' }))

    expect(handlers.onToggleZoom).toHaveBeenCalledWith('pane-1')
  })
})
