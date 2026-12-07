import { bridge } from '../../bridge/bridge'
import type { BrowserWebMessage } from '../../bridge/browserMessages'
import { awaitReply } from '../../bridge/requestListeners'

const DEFAULT_TIMEOUT_MS = 10_000
const NO_ANSWER = 'Le navigateur de Tily n’a pas répondu à temps.'

type WithoutRequest<T> = T extends unknown ? Omit<T, 'request'> : never

type BrowserRequest = WithoutRequest<BrowserWebMessage>

interface BrowserReply {
  result?: unknown
}

export const requestBrowser = async <T>(message: BrowserRequest, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> => {
  const reply = await awaitReply<BrowserReply>((request) => bridge.send({ ...message, request } as BrowserWebMessage), { timeoutMs, timeoutError: NO_ANSWER })
  return reply.result as T
}
