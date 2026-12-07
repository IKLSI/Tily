import { beforeEach, describe, expect, it } from 'vitest'
import { usePasteStore } from '../features/terminal/pasteStore'
import { useUiStore } from '../stores/uiStore'
import { closeModalDialogs, confirmationOpen, modalOpen } from './modalState'

describe('modalState', () => {
  beforeEach(() => {
    closeModalDialogs()
  })

  it('ne voit aucune fenêtre ouverte au départ', () => {
    expect(modalOpen()).toBe(false)
    expect(confirmationOpen()).toBe(false)
  })

  it('compte la palette comme modale mais pas comme confirmation', () => {
    useUiStore.getState().openPalette()

    expect(modalOpen()).toBe(true)
    expect(confirmationOpen()).toBe(false)
  })

  it('ferme toutes les fenêtres ouvertes', () => {
    useUiStore.getState().openSettings()
    usePasteStore.getState().ask({ paneId: 'pane', text: 'a\nb', lines: ['a', 'b'] })

    expect(confirmationOpen()).toBe(true)
    closeModalDialogs()

    expect(modalOpen()).toBe(false)
    expect(usePasteStore.getState().request).toBeNull()
  })
})
