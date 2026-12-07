import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { awaitReply, dispatchReply } from './requestListeners'

const TIMEOUT_MS = 1000
const TIMEOUT_ERROR = 'Pas de réponse.'
const WAIT = { type: 'demo.reply', timeoutMs: TIMEOUT_MS, timeoutError: TIMEOUT_ERROR }

describe('awaitReply', () => {
  let sentRequest = 0
  const send = (request: number): void => {
    sentRequest = request
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('rend la réponse du type attendu et ignore les autres', async () => {
    const reply = awaitReply<{ value: number }>(send, WAIT)

    expect(dispatchReply('demo.other', sentRequest, { value: 1 })).toBe(true)
    dispatchReply('demo.reply', sentRequest, { value: 2 })

    await expect(reply).resolves.toEqual({ value: 2 })
    expect(dispatchReply('demo.reply', sentRequest, { value: 3 })).toBe(false)
  })

  it('rejette une réponse qui porte une erreur', async () => {
    const reply = awaitReply(send, WAIT)

    dispatchReply('demo.reply', sentRequest, { error: 'Échec de l’hôte.' })

    await expect(reply).rejects.toThrow('Échec de l’hôte.')
  })

  it('rejette après le délai et oublie la demande', async () => {
    const reply = awaitReply(send, WAIT)
    const rejected = expect(reply).rejects.toThrow(TIMEOUT_ERROR)

    vi.advanceTimersByTime(TIMEOUT_MS)

    await rejected
    expect(dispatchReply('demo.reply', sentRequest, {})).toBe(false)
  })

  it('rejette et oublie la demande quand l’envoi échoue', async () => {
    const reply = awaitReply(() => {
      throw new Error('Pont indisponible.')
    }, WAIT)

    await expect(reply).rejects.toThrow('Pont indisponible.')
    expect(vi.getTimerCount()).toBe(0)
  })
})
