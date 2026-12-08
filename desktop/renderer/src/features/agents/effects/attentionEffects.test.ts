import { beforeEach, describe, expect, it } from 'vitest'
import { AttentionEffect, AttentionKind, type NotificationSettings } from '../../../bridge/messages'
import { useHostStore } from '../../../stores/hostStore'
import { effectSettingsOf } from './attentionEffects'

const notifications = {
  doneEffect: { enabled: true, effect: AttentionEffect.Ring, color: '#63e6be' },
  waitingEffect: { enabled: false, effect: AttentionEffect.Pulse, color: '#ffb340' },
} as NotificationSettings

describe('effectSettingsOf', () => {
  beforeEach(() => {
    useHostStore.setState({ settingsSnapshot: { settings: { notifications } } as never })
  })

  it.each([
    [AttentionKind.Done, AttentionEffect.Ring],
    [AttentionKind.Waiting, AttentionEffect.Pulse],
  ])('returns the effect configured for %s', (kind, effect) => {
    expect(effectSettingsOf(kind)?.effect).toBe(effect)
  })

  it('returns nothing before settings are loaded', () => {
    useHostStore.setState({ settingsSnapshot: null })
    expect(effectSettingsOf(AttentionKind.Done)).toBeUndefined()
  })
})
