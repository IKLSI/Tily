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

  it('returns the done effect for a finished agent', () => {
    expect(effectSettingsOf(AttentionKind.Done)?.effect).toBe(AttentionEffect.Ring)
  })

  it('returns the waiting effect for a waiting agent', () => {
    expect(effectSettingsOf(AttentionKind.Waiting)?.effect).toBe(AttentionEffect.Pulse)
  })

  it('returns nothing before settings are loaded', () => {
    useHostStore.setState({ settingsSnapshot: null })
    expect(effectSettingsOf(AttentionKind.Done)).toBeUndefined()
  })
})
