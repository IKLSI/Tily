import { describe, expect, it } from 'vitest'
import { isWithinFolder, sameFolder, withoutTrailingSeparators } from './paths'

describe('paths', () => {
  it('retire les séparateurs de fin', () => {
    expect(withoutTrailingSeparators('/p/projet//')).toBe('/p/projet')
    expect(withoutTrailingSeparators('/p/projet')).toBe('/p/projet')
  })

  it('reconnaît un chemin dans un dossier, sans tenir compte de la casse', () => {
    expect(isWithinFolder('/P/Projet/src/a.ts', '/p/projet/')).toBe(true)
    expect(isWithinFolder('/p/projet', '/p/projet')).toBe(true)
    expect(isWithinFolder('/p/projet-bis/a.ts', '/p/projet')).toBe(false)
  })

  it('compare deux dossiers sans tenir compte de la casse ni du séparateur de fin', () => {
    expect(sameFolder('/p/Projet/', '/p/projet')).toBe(true)
    expect(sameFolder('/p/projet', '/p/projet/src')).toBe(false)
  })
})
