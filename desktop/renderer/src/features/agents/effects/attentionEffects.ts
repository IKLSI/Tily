import { AttentionEffect, AttentionKind, type AttentionEffectSettings } from '../../../bridge/messages'
import { useHostStore } from '../../../stores/hostStore'
import { effectRunning } from './effectKit'
import { playConfetti, playFireworks, playMatrix, playWarp } from './canvasEffects'
import { playBanner, playFlash, playGlitch, playLaser, playOrbit, playPulse, playRays, playShake, playWave } from './overlayEffects'
import { playPill, playRing } from './validationEffects'

const LABELS: Record<AttentionKind, string> = {
  [AttentionKind.Done]: 'TERMINÉ',
  [AttentionKind.Waiting]: 'EN ATTENTE',
}

const PLAYERS: Record<AttentionEffect, (color: string, label: string, kind: AttentionKind) => void> = {
  [AttentionEffect.Pulse]: playPulse,
  [AttentionEffect.Wave]: playWave,
  [AttentionEffect.Banner]: playBanner,
  [AttentionEffect.Rays]: playRays,
  [AttentionEffect.Orbit]: playOrbit,
  [AttentionEffect.Laser]: playLaser,
  [AttentionEffect.Flash]: playFlash,
  [AttentionEffect.Glitch]: playGlitch,
  [AttentionEffect.Shake]: playShake,
  [AttentionEffect.Confetti]: playConfetti,
  [AttentionEffect.Fireworks]: playFireworks,
  [AttentionEffect.Matrix]: playMatrix,
  [AttentionEffect.Warp]: playWarp,
  [AttentionEffect.Ring]: playRing,
  [AttentionEffect.Pill]: playPill,
}

export const ATTENTION_EFFECT_LABELS: [AttentionEffect, string][] = [
  [AttentionEffect.Ring, 'Anneau de validation'],
  [AttentionEffect.Pill, 'Pilule flottante'],
  [AttentionEffect.Pulse, 'Bordure'],
  [AttentionEffect.Wave, 'Onde'],
  [AttentionEffect.Banner, 'Bannière'],
  [AttentionEffect.Rays, 'Rayons'],
  [AttentionEffect.Orbit, 'Comètes'],
  [AttentionEffect.Laser, 'Laser'],
  [AttentionEffect.Flash, 'Stroboscope'],
  [AttentionEffect.Glitch, 'Glitch'],
  [AttentionEffect.Shake, 'Secousse'],
  [AttentionEffect.Confetti, 'Confettis'],
  [AttentionEffect.Fireworks, 'Feux d’artifice'],
  [AttentionEffect.Matrix, 'Pluie de code'],
  [AttentionEffect.Warp, 'Hyperespace'],
]

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const playAttentionEffect = (settings: AttentionEffectSettings, kind: AttentionKind): void => {
  if (!prefersReducedMotion() && !effectRunning()) {
    PLAYERS[settings.effect](settings.color, LABELS[kind], kind)
  }
}

export const effectSettingsOf = (kind: AttentionKind): AttentionEffectSettings | undefined => {
  const notifications = useHostStore.getState().settingsSnapshot?.settings.notifications
  return kind === AttentionKind.Done ? notifications?.doneEffect : notifications?.waitingEffect
}

export const playAgentEffect = (kind: AttentionKind): void => {
  const settings = effectSettingsOf(kind)
  if (settings?.enabled) {
    playAttentionEffect(settings, kind)
  }
}
