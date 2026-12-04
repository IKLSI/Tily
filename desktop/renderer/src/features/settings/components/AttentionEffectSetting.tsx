import type { ChangeEvent } from 'react'
import { AttentionEffect, AttentionKind, type AttentionEffectSettings } from '../../../bridge/messages'
import { ATTENTION_EFFECT_LABELS, playAttentionEffect } from '../../agents/effects/attentionEffects'
import { ColorInput } from '../../appearance/components/ColorInput'
import { SETTINGS_CHECKBOX, SETTINGS_INPUT, SETTINGS_SECONDARY } from './settingsStyles'

interface AttentionEffectSettingProps {
  label: string
  kind: AttentionKind
  effect: AttentionEffectSettings
  onChange: (patch: Partial<AttentionEffectSettings>) => void
}

export function AttentionEffectSetting({ label, kind, effect, onChange }: AttentionEffectSettingProps) {
  const handleEnabledChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ enabled: event.target.checked })
  const handleEffectChange = (event: ChangeEvent<HTMLSelectElement>) => onChange({ effect: event.target.value as AttentionEffect })
  const handleColorChange = (color: string) => onChange({ color })
  const handleTest = () => playAttentionEffect(effect, kind)
  const testLabel = `Tester l’effet : ${label}`

  return (
    <>
      <label className={`${SETTINGS_CHECKBOX} min-h-[30px]`}>
        <input type="checkbox" checked={effect.enabled} onChange={handleEnabledChange} />
        Effet visuel
      </label>
      {effect.enabled && (
        <span className="flex items-center gap-2">
          <select className={SETTINGS_INPUT} aria-label={`Effet : ${label}`} value={effect.effect} onChange={handleEffectChange}>
            {ATTENTION_EFFECT_LABELS.map(([value, effectLabel]) => (
              <option key={value} value={value}>
                {effectLabel}
              </option>
            ))}
          </select>
          <ColorInput value={effect.color} label={`Couleur : ${label}`} onChange={handleColorChange} />
          <button type="button" className={`${SETTINGS_SECONDARY} shrink-0`} data-tip={testLabel} onClick={handleTest}>
            Tester
          </button>
        </span>
      )}
    </>
  )
}
