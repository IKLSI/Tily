import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTab } from '../../../model/session'
import { TabStripTab } from './TabStripTab'

const renderTab = () => {
  const tab = { ...createTab('/tmp', 'zsh'), name: 'Serveur' }
  const handlers = {
    onSelect: vi.fn(),
    onStartRename: vi.fn(),
    onCommitRename: vi.fn(),
    onCancelRename: vi.fn(),
    onClose: vi.fn(),
    onShift: vi.fn(),
    onMove: vi.fn(),
    onOpenMenu: vi.fn(),
  }
  render(
    <div role="tablist">
      <TabStripTab tab={tab} workspaceId="ws" active dragging={false} renaming={false} sidebarCollapsed={false} {...handlers} />
    </div>,
  )
  return { tab, handlers }
}

describe('TabStripTab', () => {
  afterEach(cleanup)

  it('sélectionne et ferme l’onglet', () => {
    const { tab, handlers } = renderTab()

    fireEvent.click(screen.getByRole('tab'))
    fireEvent.click(screen.getByRole('button', { name: 'Fermer l’onglet' }))

    expect(handlers.onSelect).toHaveBeenCalledWith(tab.id)
    expect(handlers.onClose).toHaveBeenCalledWith(tab.id)
  })

  it('renomme avec F2 et déplace avec Alt + flèche', () => {
    const { tab, handlers } = renderTab()
    const tabButton = screen.getByRole('tab')

    fireEvent.keyDown(tabButton, { key: 'F2' })
    fireEvent.keyDown(tabButton, { key: 'ArrowRight', altKey: true })

    expect(handlers.onStartRename).toHaveBeenCalledWith(tab.id)
    expect(handlers.onShift).toHaveBeenCalledWith(tab.id, 1)
  })

  it('ferme l’onglet au clic du milieu', () => {
    const { tab, handlers } = renderTab()

    fireEvent(screen.getByRole('tab'), new MouseEvent('auxclick', { bubbles: true, button: 1 }))

    expect(handlers.onClose).toHaveBeenCalledWith(tab.id)
  })
})
