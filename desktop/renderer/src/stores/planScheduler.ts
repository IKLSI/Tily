const PLAN_DELAY_MS = 250

export interface PlanScheduler {
  schedule: (delay?: number) => void
  cancel: () => void
}

export const createPlanScheduler = (requestPlan: () => number, sendPlan: (request: number) => void): PlanScheduler => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const cancel = (): void => clearTimeout(timer)
  const schedule = (delay = PLAN_DELAY_MS): void => {
    cancel()
    const request = requestPlan()
    timer = setTimeout(() => sendPlan(request), delay)
  }
  return { schedule, cancel }
}
