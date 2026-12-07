import { describe, expect, it } from 'vitest'
import { hexToHsv, hsvToHex, hsvToRgb, parseHex, rgbToHex, rgbToHsv } from './colorMath'

describe('parseHex', () => {
  it('normalise les formes courtes et longues, avec ou sans dièse', () => {
    expect(parseHex('#ABC')).toBe('#aabbcc')
    expect(parseHex('8FB39F')).toBe('#8fb39f')
    expect(parseHex(' #8fb39f ')).toBe('#8fb39f')
  })

  it('refuse les valeurs invalides', () => {
    expect(parseHex('')).toBeNull()
    expect(parseHex('#12')).toBeNull()
    expect(parseHex('#gggggg')).toBeNull()
    expect(parseHex('#1234567')).toBeNull()
  })
})

describe('conversions', () => {
  it('convertit les couleurs primaires', () => {
    expect(rgbToHsv([255, 0, 0])).toEqual({ hue: 0, saturation: 1, value: 1 })
    expect(rgbToHsv([0, 255, 0]).hue).toBe(120)
    expect(rgbToHsv([0, 0, 255]).hue).toBe(240)
    expect(hsvToRgb({ hue: 120, saturation: 1, value: 1 })).toEqual([0, 255, 0])
  })

  it('rend un gris sans saturation', () => {
    expect(hexToHsv('#808080').saturation).toBe(0)
    expect(hexToHsv('#000000').value).toBe(0)
  })

  it('revient à la même couleur après un aller-retour', () => {
    for (const hex of ['#8fb39f', '#121416', '#ffffff', '#ff7a00', '#3b82f6']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex)
    }
  })

  it('borne les canaux à l’écriture hexadécimale', () => {
    expect(rgbToHex([300, -5, 15.4])).toBe('#ff000f')
  })
})
