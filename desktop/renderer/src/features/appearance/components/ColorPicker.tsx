import { useState } from 'react'
import { clamp, hexToHsv, hsvToHex, hsvToRgb, parseHex, rgbToHex, type Hsv } from '../../../model/colorMath'
import { ChannelField } from './ChannelField'
import { EyeDropperButton } from './EyeDropperButton'
import { HueSlider } from './HueSlider'
import { SaturationSquare } from './SaturationSquare'

interface ColorPickerProps {
  value: string
  onChange: (color: string) => void
}

const CHANNEL_LABELS = ['R', 'V', 'B']
const CHANNEL_MAX = 255

const normalizeChannel = (input: string): string | null => {
  const channel = Number(input)
  return /^\d{1,3}$/.test(input.trim()) && channel <= CHANNEL_MAX ? String(channel) : null
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value))
  const [syncedValue, setSyncedValue] = useState(value)
  if (value !== syncedValue) {
    setSyncedValue(value)
    const external = parseHex(value)
    if (external !== null && external !== hsvToHex(hsv)) {
      setHsv(hexToHsv(external))
    }
  }
  const hex = hsvToHex(hsv)
  const rgb = hsvToRgb(hsv)

  const apply = (next: Hsv) => {
    const nextHex = hsvToHex(next)
    setHsv(next)
    setSyncedValue(nextHex)
    onChange(nextHex)
  }

  const applyHex = (normalized: string) => apply(hexToHsv(normalized))

  const applyChannel = (index: number, channel: string) => {
    const next = [...rgb] as [number, number, number]
    next[index] = clamp(Number(channel), 0, CHANNEL_MAX)
    apply(hexToHsv(rgbToHex(next)))
  }

  return (
    <div className="flex w-[232px] flex-col gap-[12px] p-[12px]">
      <SaturationSquare hsv={hsv} onChange={(saturation, brightness) => apply({ ...hsv, saturation, value: brightness })} />
      <div className="flex items-center gap-[10px]">
        <EyeDropperButton onPick={applyHex} />
        <span className="h-[28px] w-[28px] shrink-0 rounded-full border border-tily-line" style={{ backgroundColor: hex }} />
        <HueSlider hue={hsv.hue} onChange={(hue) => apply({ ...hsv, hue })} />
      </div>
      <div className="flex items-start gap-[6px]">
        <ChannelField label="Hex" value={hex} width="flex-[2.4]" normalize={parseHex} onCommit={applyHex} />
        {rgb.map((channel, index) => (
          <ChannelField key={CHANNEL_LABELS[index]} label={CHANNEL_LABELS[index]!} value={String(channel)} width="flex-1" normalize={normalizeChannel} onCommit={(normalized) => applyChannel(index, normalized)} />
        ))}
      </div>
    </div>
  )
}
