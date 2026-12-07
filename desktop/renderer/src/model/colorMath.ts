import { hexToRgb } from './colors'

export interface Hsv {
  hue: number
  saturation: number
  value: number
}

export type Rgb = [number, number, number]

const HEX_RADIX = 16
const CHANNEL_MAX = 255
const HUE_MAX = 360
const HUE_SECTOR = 60
const HEX_PATTERN = /^[0-9a-f]{6}$/i
const SHORT_HEX_PATTERN = /^[0-9a-f]{3}$/i

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

export const parseHex = (input: string): string | null => {
  const digits = input.trim().replace(/^#/, '')
  if (SHORT_HEX_PATTERN.test(digits)) {
    return `#${digits.split('').map((digit) => digit + digit).join('').toLowerCase()}`
  }
  return HEX_PATTERN.test(digits) ? `#${digits.toLowerCase()}` : null
}

export const rgbToHex = (rgb: Rgb): string =>
  `#${rgb.map((channel) => clamp(Math.round(channel), 0, CHANNEL_MAX).toString(HEX_RADIX).padStart(2, '0')).join('')}`

export const rgbToHsv = ([red, green, blue]: Rgb): Hsv => {
  const max = Math.max(red, green, blue)
  const delta = max - Math.min(red, green, blue)
  let hue = 0
  if (delta > 0) {
    if (max === red) {
      hue = ((green - blue) / delta) % 6
    } else if (max === green) {
      hue = (blue - red) / delta + 2
    } else {
      hue = (red - green) / delta + 4
    }
  }
  return {
    hue: (hue * HUE_SECTOR + HUE_MAX) % HUE_MAX,
    saturation: max === 0 ? 0 : delta / max,
    value: max / CHANNEL_MAX,
  }
}

export const hsvToRgb = ({ hue, saturation, value }: Hsv): Rgb => {
  const channel = (offset: number): number => {
    const sector = (offset + hue / HUE_SECTOR) % 6
    return Math.round((value - value * saturation * Math.max(0, Math.min(sector, 4 - sector, 1))) * CHANNEL_MAX)
  }
  return [channel(5), channel(3), channel(1)]
}

export const hexToHsv = (hex: string): Hsv => rgbToHsv(hexToRgb(hex))

export const hsvToHex = (hsv: Hsv): string => rgbToHex(hsvToRgb(hsv))
