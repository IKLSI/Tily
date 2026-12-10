import { describe, expect, it } from 'vitest'
import { authorColor, avatarInk, avatarInkFill } from './authorAvatar'
import { GRAPH_LANE_COLORS } from './components/gitGraphStyles'

describe('authorColor', () => {
  it('rend toujours la même couleur pour le même e-mail, sans tenir compte de la casse', () => {
    expect(authorColor('Kyl@Example.com')).toBe(authorColor(' kyl@example.com '))
  })

  it('reste dans la palette des voies', () => {
    for (const email of ['a@b.c', 'dev@tily.app', '', 'très@long.example.org']) {
      const color = authorColor(email)
      expect(color).toBeGreaterThanOrEqual(0)
      expect(color).toBeLessThan(GRAPH_LANE_COLORS)
    }
  })

  it('distingue des auteurs différents', () => {
    const colors = new Set(['a@x.fr', 'b@x.fr', 'c@x.fr', 'd@x.fr', 'e@x.fr', 'f@x.fr'].map(authorColor))
    expect(colors.size).toBeGreaterThan(2)
  })
})

describe('avatarInk', () => {
  it('assombrit les initiales sur les teintes claires et les blanchit sinon', () => {
    expect(avatarInk(2)).toBe('text-tily-paper')
    expect(avatarInk(0)).toBe('text-white')
    expect(avatarInkFill(6)).toBe('fill-tily-paper')
    expect(avatarInkFill(3)).toBe('fill-white')
  })
})
