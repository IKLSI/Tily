import { describe, expect, it } from 'vitest'
import { mixColors } from './colors'

describe('mixColors', () => {
  it('rend le fond à 0 et la couleur à 1', () => {
    expect(mixColors('#8fb39f', '#121416', 0)).toBe('#121416')
    expect(mixColors('#8fb39f', '#121416', 1)).toBe('#8fb39f')
  })

  it('mélange chaque canal au prorata', () => {
    expect(mixColors('#ffffff', '#000000', 0.5)).toBe('#808080')
  })
})
