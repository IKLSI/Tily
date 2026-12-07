import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlanScheduler } from './planScheduler'

const PLAN_DELAY_MS = 250

describe('createPlanScheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('n’envoie que la dernière demande après le délai', () => {
    let request = 0
    const sendPlan = vi.fn()
    const scheduler = createPlanScheduler(() => ++request, sendPlan)

    scheduler.schedule()
    vi.advanceTimersByTime(PLAN_DELAY_MS - 1)
    scheduler.schedule()
    vi.advanceTimersByTime(PLAN_DELAY_MS - 1)
    expect(sendPlan).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)

    expect(sendPlan).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('envoie sans attendre avec un délai nul et n’envoie rien après une annulation', () => {
    const sendPlan = vi.fn()
    const scheduler = createPlanScheduler(() => 1, sendPlan)

    scheduler.schedule(0)
    vi.advanceTimersByTime(0)
    scheduler.schedule()
    scheduler.cancel()
    vi.advanceTimersByTime(PLAN_DELAY_MS)

    expect(sendPlan).toHaveBeenCalledExactlyOnceWith(1)
  })
})
