import { describe, expect, it } from 'vitest'
import { GitRefKind, type GitRefLabel } from '../../bridge/gitMessages'
import { estimatedPillWidth, visibleRefCount } from './gitRefFit'

const label = (patch: Partial<GitRefLabel>): GitRefLabel => ({ name: 'main', kind: GitRefKind.Branch, current: false, remotes: [], ...patch })

describe('visibleRefCount', () => {
  it('montre toutes les étiquettes quand la colonne est assez large', () => {
    expect(visibleRefCount([60, 60, 60], 400)).toBe(3)
  })

  it('réserve la place du compteur « +N » quand tout ne tient pas', () => {
    expect(visibleRefCount([100, 100, 100], 260)).toBe(2)
  })

  it('montre toujours au moins une étiquette', () => {
    expect(visibleRefCount([300, 300], 100)).toBe(1)
    expect(visibleRefCount([], 100)).toBe(1)
  })
})

describe('estimatedPillWidth', () => {
  it('compte la coche de la branche courante et l’icône de distante', () => {
    const plain = estimatedPillWidth(label({}), 'main')
    expect(estimatedPillWidth(label({ current: true }), 'main')).toBeGreaterThan(plain)
    expect(estimatedPillWidth(label({ remotes: ['origin/main'] }), 'main')).toBeGreaterThan(plain)
  })
})
