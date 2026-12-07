const FALLBACK_RGB: [number, number, number] = [255, 255, 255]
const HEX_RADIX = 16
const CHANNEL_DIGITS = 2

export const hexToRgb = (hex: string): [number, number, number] => {
  const digits = hex.trim().replace(/^#/, '')
  const full = digits.length === 3 ? digits.split('').map((digit) => digit + digit).join('') : digits
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    return FALLBACK_RGB
  }
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + CHANNEL_DIGITS), HEX_RADIX)) as [number, number, number]
}

export const mixColors = (color: string, background: string, ratio: number): string => {
  const front = hexToRgb(color)
  const back = hexToRgb(background)
  const channels = front.map((channel, index) => Math.round(back[index]! + (channel - back[index]!) * ratio))
  return `#${channels.map((channel) => channel.toString(HEX_RADIX).padStart(CHANNEL_DIGITS, '0')).join('')}`
}
