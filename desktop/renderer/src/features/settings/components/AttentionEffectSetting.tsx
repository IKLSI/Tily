import type { ChangeEvent } from 'react'
import { AttentionEffect, AttentionKind, type AttentionEffectSettings } from '../../../bridge/messages'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { ATTENTION_EFFECT_LABELS, playAttentionEffect } from '../../agents/effects/attentionEffects'
import { ColorInput } from '../../appearance/components/ColorInput'
import { SETTINGS_CHECKBOX, SETTINGS_ICON_BUTTON, SETTINGS_INPUT } from './settingsStyles'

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
    <div className="flex flex-col gap-1.5">
      <label className={SETTINGS_CHECKBOX}>
        <input type="checkbox" checked={effect.enabled} onChange={handleEnabledChange} />
        Effet visuel
      </label>
      {effect.enabled && (
        <span className="flex items-center gap-1.5">
          <select className={SETTINGS_INPUT} aria-label={`Effet : ${label}`} value={effect.effect} onChange={handleEffectChange}>
            {ATTENTION_EFFECT_LABELS.map(([value, effectLabel]) => (
              <option key={value} value={value}>
                {effectLabel}
              </option>
            ))}
          </select>
          <ColorInput value={effect.color} label={`Couleur : ${label}`} onChange={handleColorChange} />
          <button type="button" className={SETTINGS_ICON_BUTTON} aria-label={testLabel} data-tip={testLabel} onClick={handleTest}>
            <Icon name={IconName.Play} />
          </button>
        </span>
      )}
    </div>
  )
}
