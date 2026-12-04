import { describe, expect, it } from 'vitest'
import { withGitmoji } from './gitmojis'

describe('withGitmoji', () => {
  it('ajoute le gitmoji au début d’un message', () => {
    expect(withGitmoji('Corriger le tri', '🐛')).toBe('🐛 Corriger le tri')
  })

  it('remplace le gitmoji déjà présent', () => {
    expect(withGitmoji('✨ Ajouter le tri', '🐛')).toBe('🐛 Ajouter le tri')
  })

  it('fonctionne sur un message vide', () => {
    expect(withGitmoji('', '✨')).toBe('✨ ')
  })
})
