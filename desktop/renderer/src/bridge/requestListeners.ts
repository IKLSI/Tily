const FIRST_AGENT_REQUEST = 1_000_000

export const CANCELLED_REPLY = 'cancelled'

type ReplyListener = (type: string, message: unknown) => void

const listeners = new Map<number, ReplyListener>()
let nextRequest = FIRST_AGENT_REQUEST

export const newAgentRequest = (): number => nextRequest++

export const listenReplies = (request: number, listener: ReplyListener): (() => void) => {
  listeners.set(request, listener)
  return () => {
    listeners.delete(request)
  }
}

export const dispatchReply = (type: string, request: number | undefined, message: unknown): boolean => {
  const listener = request === undefined ? undefined : listeners.get(request)
  listener?.(type, message)
  return listener !== undefined
}

interface ReplyWait {
  type?: string
  timeoutMs: number
  timeoutError: string
}

const failureOf = (message: unknown): string | undefined => {
  const failure = (message as { error?: unknown } | undefined)?.error
  return typeof failure === 'string' && failure.length > 0 ? failure : undefined
}

export const awaitReply = <T>(send: (request: number) => void, { type, timeoutMs, timeoutError }: ReplyWait): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const request = newAgentRequest()
    const timer = setTimeout(() => {
      listeners.delete(request)
      reject(new Error(timeoutError))
    }, timeoutMs)
    const finish = (): void => {
      clearTimeout(timer)
      listeners.delete(request)
    }
    listenReplies(request, (replyType, message) => {
      if (type !== undefined && replyType !== type) {
        return
      }
      finish()
      const failure = failureOf(message)
      if (failure) {
        reject(new Error(failure))
      } else {
        resolve(message as T)
      }
    })
    try {
      send(request)
    } catch (error) {
      finish()
      reject(error instanceof Error ? error : new Error(String(error)))
    }
  })
