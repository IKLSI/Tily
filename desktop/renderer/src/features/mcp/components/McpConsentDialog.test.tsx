import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMcpConsentStore } from '../mcpConsentStore'
import { McpConsentDialog } from './McpConsentDialog'

const ARM_DELAY_MS = 600

const request = { id: 1, agent: 'Claude Code', action: 'Lancer une commande', target: 'Tily › zsh', detail: 'rm -rf build' }

describe('McpConsentDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useMcpConsentStore.setState({ queue: [request] })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('affiche la demande et place le focus sur Refuser', () => {
    render(<McpConsentDialog />)

    expect(screen.getByText('rm -rf build')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Refuser' }))
  })

  it('ignore Autoriser avant le délai d’armement puis l’accepte', () => {
    render(<McpConsentDialog />)
    const allow = screen.getByRole('button', { name: 'Autoriser' })

    fireEvent.click(allow)
    expect(useMcpConsentStore.getState().queue).toHaveLength(1)

    act(() => {
      vi.advanceTimersByTime(ARM_DELAY_MS)
    })
    fireEvent.click(allow)
    expect(useMcpConsentStore.getState().queue).toHaveLength(0)
  })

  it('refuse la demande avec Échap', () => {
    render(<McpConsentDialog />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(useMcpConsentStore.getState().queue).toHaveLength(0)
  })
})
