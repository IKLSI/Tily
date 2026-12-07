import { describe, expect, it } from 'vitest'
import { hexToRgb } from '../../../model/colors'
import { inverseOf, shadesOf } from './effectKit'

describe('hexToRgb', () => {
  it('lit les couleurs sur six chiffres', () => {
    expect(hexToRgb('#63e6be')).toEqual([99, 230, 190])
    expect(hexToRgb('#FFB340')).toEqual([255, 179, 64])
  })

  it('développe les couleurs sur trois chiffres', () => {
    expect(hexToRgb('#0af')).toEqual([0, 170, 255])
  })

  it('accepte l’absence de dièse et les espaces', () => {
    expect(hexToRgb(' 63e6be ')).toEqual([99, 230, 190])
  })

  it('retombe sur le blanc pour une valeur invalide', () => {
    expect(hexToRgb('rouge')).toEqual([255, 255, 255])
    expect(hexToRgb('#12345')).toEqual([255, 255, 255])
    expect(hexToRgb('')).toEqual([255, 255, 255])
  })

  it('alimente les nuances et l’inverse', () => {
    expect(inverseOf('#000')).toBe('rgb(255 255 255)')
    expect(shadesOf('#ff0000')).toEqual(['#ff0000', 'rgb(255 128 128)', 'rgb(166 0 0)'])
  })
})
