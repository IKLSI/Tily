import { describe, expect, it } from 'vitest'
import { relativeEntryPath } from './fileTree'

describe('relativeEntryPath', () => {
  it('rend le chemin relatif à la racine, sans tenir compte de la casse ni du séparateur de fin', () => {
    expect(relativeEntryPath('/p/Projet/', '/p/projet/src/a.ts')).toBe('src/a.ts')
  })

  it('garde le chemin complet hors de la racine ou pour la racine elle-même', () => {
    expect(relativeEntryPath('/p/projet', '/p/projet-bis/a.ts')).toBe('/p/projet-bis/a.ts')
    expect(relativeEntryPath('/p/projet', '/p/projet')).toBe('/p/projet')
  })
})
