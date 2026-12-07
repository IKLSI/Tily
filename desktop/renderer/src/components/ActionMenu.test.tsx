import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ActionMenu, type ActionMenuItem } from './ActionMenu'

const ITEMS: ActionMenuItem[] = [
  { id: 'ouvrir', label: 'Ouvrir', run: vi.fn() },
  { id: 'copier', label: 'Copier', run: vi.fn() },
]

describe('ActionMenu', () => {
  afterEach(cleanup)

  it('garde le focus de l’élément choisi quand le parent redonne un nouveau onClose', () => {
    const { rerender } = render(<ActionMenu label="Actions" items={ITEMS} onClose={() => {}} />)
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })

    rerender(<ActionMenu label="Actions" items={ITEMS} onClose={() => {}} />)

    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Copier' }))
  })

  it('ferme avec le dernier onClose reçu lors d’un clic en dehors', () => {
    const first = vi.fn()
    const latest = vi.fn()
    const { rerender } = render(<ActionMenu label="Actions" items={ITEMS} onClose={first} />)
    rerender(<ActionMenu label="Actions" items={ITEMS} onClose={latest} />)

    fireEvent.pointerDown(document.body)

    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledOnce()
  })
})
