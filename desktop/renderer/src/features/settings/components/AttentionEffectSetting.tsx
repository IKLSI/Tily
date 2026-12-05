import type { ChangeEvent } from 'react'
import { AttentionEffect, AttentionKind, type AttentionEffectSettings } from '../../../bridge/messages'
import { ATTENTION_EFFECT_LABELS, playAttentionEffect, prefersReducedMotion } from '../../agents/effects/attentionEffects'
import { ColorInput } from '../../appearance/components/ColorInput'
import { useHostStore } from '../../../stores/hostStore'
import { SETTINGS_INPUT, SETTINGS_SECONDARY } from './settingsStyles'

interface AttentionEffectSettingProps {
  label: string
  kind: AttentionKind
  effect: AttentionEffectSettings
  onChange: (patch: Partial<AttentionEffectSettings>) => void
}

const NO_EFFECT = 'none'
const REDUCED_MOTION_STATUS = 'Effet non joué : les animations sont réduites dans les réglages d’accessibilité de macOS.'

export function AttentionEffectSetting({ label, kind, effect, onChange }: AttentionEffectSettingProps) {
  const handleEffectChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target
    onChange(value === NO_EFFECT ? { enabled: false } : { enabled: true, effect: value as AttentionEffect })
  }
  const handleColorChange = (color: string) => onChange({ color })
  const handleTest = () => {
    if (prefersReducedMotion()) {
      useHostStore.getState().setStatus(REDUCED_MOTION_STATUS)
      return
    }
    playAttentionEffect(effect, kind)
  }
  const testLabel = `Tester l’effet : ${label}`

  return (
    <span className="flex items-center gap-2">
      <select className={SETTINGS_INPUT} aria-label={`Effet : ${label}`} value={effect.enabled ? effect.effect : NO_EFFECT} onChange={handleEffectChange}>
        <option value={NO_EFFECT}>Aucun</option>
        {ATTENTION_EFFECT_LABELS.map(([value, effectLabel]) => (
          <option key={value} value={value}>
            {effectLabel}
          </option>
        ))}
      </select>
      {effect.enabled && (
        <>
          <ColorInput value={effect.color} label={`Couleur : ${label}`} onChange={handleColorChange} />
          <button type="button" className={`${SETTINGS_SECONDARY} shrink-0`} data-tip={testLabel} onClick={handleTest}>
            Tester
          </button>
        </>
      )}
    </span>
  )
}
